"use client";

import type { MotionValue } from "motion/react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { type Ref, useEffect, useRef, useState } from "react";

// Land mask: Natural Earth 1:110m land (public domain), rasterized to a half-degree grid,
// 720 x 360 cells, row-major from 90N/180W, one bit per cell (LSB first).
const LAND_URL = "/land.bin";
const CELL = 0.5; // degrees per mask cell
const COLS = 360 / CELL;
const ROWS = 180 / CELL;

const ROW_STEP = 0.65; // degrees between dot rows; also the dot spacing along each row
const TILT = 0.5; // pitch toward the viewer so central Europe sits near the middle (rad)
const TURN = 1.08; // total spin from entering the viewport to settling (rad)
const BLEED = 2; // canvas size relative to the layout box; the globe keeps the box size
const OCEAN = 0.16; // brightness of ocean dots relative to land; 0 drops them
const ZOOM_FROM = 0.15; // scroll progress where the zoom starts
const MAX_ZOOM = 4;
const HOME = { lat: 50.4372, lon: 15.3516, zone: "Europe/Prague" }; // Czech Republic
const SETTLE = 0.75; // scroll progress where the globe lands; the callout plays out after it

const PLACE = "Czech Republic";
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: HOME.zone,
  hour: "2-digit",
  minute: "2-digit",
  timeZoneName: "short",
});

type Point = { x: number; y: number; z: number };
type Rotation = [
  cosSpin: number,
  sinSpin: number,
  cosTilt: number,
  sinTilt: number,
];
type View = ReturnType<typeof view>;

/* Unit sphere, y pointing down to match screen space. */
const toPoint = (lat: number, lon: number): Point => {
  const phi = (lat * Math.PI) / 180;
  const lambda = (lon * Math.PI) / 180;

  return {
    x: Math.cos(phi) * Math.sin(lambda),
    y: -Math.sin(phi),
    z: Math.cos(phi) * Math.cos(lambda),
  };
};

/* Spin around the vertical axis, then tilt toward the viewer. Mirrored in VERT. */
const rotate = (p: Point, [cs, ss, ct, st]: Rotation): Point => {
  const z1 = -p.x * ss + p.z * cs;

  return {
    x: p.x * cs + p.z * ss,
    y: p.y * ct + z1 * st,
    z: -p.y * st + z1 * ct,
  };
};

/* Dots spread evenly over the sphere's area, packed for the GPU as x, y, z, land (1 or 0). */
function globeDots(mask: Uint8Array): Float32Array {
  const isLand = (lat: number, lon: number) => {
    const row = Math.min(ROWS - 1, Math.floor((90 - lat) / CELL));
    const col = Math.min(COLS - 1, Math.floor((lon + 180) / CELL));
    const k = row * COLS + col;

    return ((mask[k >> 3] >> (k & 7)) & 1) === 1;
  };
  const out: number[] = [];

  for (let lat = -90 + ROW_STEP / 2; lat < 90; lat += ROW_STEP) {
    const n = Math.max(
      1,
      Math.round((360 / ROW_STEP) * Math.cos((lat * Math.PI) / 180)),
    );

    for (let i = 0; i < n; i++) {
      const lon = -180 + (i + 0.5) * (360 / n);
      const land = isLand(lat, lon);

      if (!land && !OCEAN) continue;

      const p = toPoint(lat, lon);
      out.push(p.x, p.y, p.z, land ? 1 : 0);
    }
  }

  return new Float32Array(out);
}

/*
 * Where the globe sits for a scroll progress: spin toward home while zooming from 1x to
 * MAX_ZOOM and sliding the view onto home, both settling at SETTLE. Sizes in css px.
 */
function view(progress: number, size: number) {
  const t = Math.min(
    1,
    Math.max(0, (progress - ZOOM_FROM) / (SETTLE - ZOOM_FROM)),
  );
  const ease = t * t * (3 - 2 * t);
  const R = (size / BLEED / 2 - 2) * (1 + (MAX_ZOOM - 1) * ease);
  const spin =
    (-HOME.lon * Math.PI) / 180 +
    (Math.min(0, progress - SETTLE) / SETTLE) * TURN;
  const rot: Rotation = [
    Math.cos(spin),
    Math.sin(spin),
    Math.cos(TILT),
    Math.sin(TILT),
  ];
  const home = rotate(toPoint(HOME.lat, HOME.lon), rot);
  const cx = size / 2 - home.x * R * ease;
  const cy = size / 2 - home.y * R * ease;
  const dot = Math.max(0.15, ((ROW_STEP * Math.PI) / 180) * R * 0.14);

  return {
    ease,
    rot,
    cx,
    cy,
    R,
    home: { x: cx + home.x * R, y: cy + home.y * R, visible: home.z > 0 },
    dot,
    ring: Math.max(9, dot * 5),
  };
}

// Dots are projected on the GPU, so a frame only sets a few uniforms.
// Far side stays faintly visible through the globe; near side brightens and grows toward the
// center, shrinking at the limb. Every dot gets an analytic soft edge inside a padded sprite,
// so its coverage doesn't depend on where it lands on the pixel grid (that caused moire rings);
// dots under 0.75 device px keep that radius and fade by area instead.
const VERT = `
attribute vec4 a; // xyz on the unit sphere, w = 1 for land

uniform vec4 rot; // cos/sin spin, cos/sin tilt
uniform vec3 view; // center x, y and radius, css px
uniform vec3 px; // canvas css size, dpr, dot radius css px

varying float alpha;
varying float rad;
varying float sprite;

void main() {
  float z1 = -a.x * rot.y + a.z * rot.x;
  vec3 p = vec3(a.x * rot.x + a.z * rot.y, a.y * rot.z + z1 * rot.w, -a.y * rot.w + z1 * rot.z);
  vec2 clip = (view.xy + p.xy * view.z) / px.x * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  bool near = p.z >= 0.0;
  float r = px.z * px.y * (near ? 0.55 + 0.45 * p.z : 0.55);
  rad = max(r, 0.75);
  sprite = 2.0 * rad + 2.0;
  gl_PointSize = sprite;
  alpha = (near ? 0.25 + 0.75 * p.z : 0.07) * min(1.0, (r * r) / (rad * rad))
    * mix(${OCEAN.toFixed(3)}, 1.0, a.w);
}`;

const FRAG = `
precision mediump float;

uniform vec3 ink;

varying float alpha;
varying float rad;
varying float sprite;

void main() {
  float d = length(gl_PointCoord - 0.5) * sprite;
  float a = alpha * clamp(rad - d + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(ink * a, a);
}`;

/* Uploads the dots once and returns their draw function, or null without WebGL. */
function createDotRenderer(
  el: HTMLCanvasElement,
  ink: string,
  dots: Float32Array,
) {
  const gl = el.getContext("webgl", {
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!gl) return null;

  const program = gl.createProgram();

  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;

    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }

  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  // biome-ignore lint/correctness/useHookAtTopLevel: This is not a hook
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, dots, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  gl.uniform3fv(gl.getUniformLocation(program, "ink"), toRgb(ink));

  const rot = gl.getUniformLocation(program, "rot");
  const center = gl.getUniformLocation(program, "view");
  const px = gl.getUniformLocation(program, "px");

  return (v: View, size: number, dpr: number) => {
    gl.viewport(0, 0, el.width, el.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4fv(rot, v.rot);
    gl.uniform3f(center, v.cx, v.cy, v.R);
    gl.uniform3f(px, size, dpr, v.dot);
    gl.drawArrays(gl.POINTS, 0, dots.length / 4);
  };
}

/* The sphere's hairline outline (like the page guides) and the home marker. */
function drawOverlay(
  ctx: CanvasRenderingContext2D,
  v: View,
  colors: { ink: string; accent: string; background: string },
) {
  ctx.globalAlpha = 0.15;
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(v.cx, v.cy, v.R, 0, Math.PI * 2);
  ctx.stroke();

  if (v.home.visible) {
    // clear the dots around the marker so it reads against the dot field
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.background;
    ctx.beginPath();
    ctx.arc(v.home.x, v.home.y, v.ring + 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.arc(v.home.x, v.home.y, Math.max(4.5, v.dot * 3), 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(v.home.x, v.home.y, v.ring, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
}

/* Any CSS color (oklch included) to 0..1 rgb, by letting a canvas resolve it. */
function toRgb(css: string): [number, number, number] {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return [1, 1, 1];

  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);

  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;

  return [r / 255, g / 255, b / 255];
}

interface DotGlobeProps {
  className?: string;
}

export function DotGlobe(props: DotGlobeProps) {
  const box = useRef<HTMLDivElement>(null);
  const dotLayer = useRef<HTMLCanvasElement>(null);
  const lineLayer = useRef<HTMLCanvasElement>(null);
  const callout = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState("");
  const reveal = useMotionValue(0);
  const draw = useRef(() => {});
  const frame = useRef(0);
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(draw.current);
  });

  const progress = () => {
    const el = box.current;
    const section = el?.closest("section");
    if (!el || !section) return 1;
    const top = el.getBoundingClientRect().top;
    const bottom = section.getBoundingClientRect().bottom;
    return Math.min(
      1,
      Math.max(0, (window.innerHeight - top) / (bottom - top)),
    );
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: progress reads refs only
  useEffect(() => {
    const dotsEl = dotLayer.current;
    const el = lineLayer.current;
    const ctx = el?.getContext("2d");
    if (!dotsEl || !el || !ctx) return;

    const style = getComputedStyle(el);
    const colors = {
      ink: style.color,
      accent:
        style.getPropertyValue("--color-accent-strong").trim() || style.color,
      background:
        style.getPropertyValue("--color-background").trim() || "transparent",
    };

    // ponytail: no fallback for dots; without WebGL or the mask only the outline and marker draw
    let drawDots: ReturnType<typeof createDotRenderer> = null;
    let cancelled = false;

    fetch(LAND_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`${LAND_URL}: ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => {
        if (cancelled) return;

        drawDots = createDotRenderer(
          dotsEl,
          colors.ink,
          globeDots(new Uint8Array(buf)),
        );
        draw.current();
      })
      .catch(console.error);

    draw.current = () => {
      const dpr = window.devicePixelRatio || 1;
      const size = el.clientWidth;
      const device = Math.round(size * dpr);

      for (const c of [el, dotsEl]) {
        if (c.width !== device) c.width = c.height = device;
      }

      const p = reduced ? 1 : progress();
      const v = view(p, size);

      drawDots?.(v, size, dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      drawOverlay(ctx, v, colors);

      // The callout sits on the marker and plays out over the scroll after the globe lands.
      const label = callout.current;

      if (label) {
        label.style.transform = `translate(${v.home.x}px, ${v.home.y}px)`;
        label.style.setProperty("--r", `${v.ring}px`);
      }

      reveal.set(v.home.visible ? Math.max(0, (p - SETTLE) / (1 - SETTLE)) : 0);
    };

    draw.current();

    const observer = new ResizeObserver(() => draw.current());
    observer.observe(el);

    return () => {
      cancelled = true;
      observer.disconnect();

      cancelAnimationFrame(frame.current);
    };
  }, [reduced]);

  // Client-only, so server and client markup match; ticks often enough to stay on the minute.
  useEffect(() => {
    const tick = () => setTime(clock.format(new Date()));
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div ref={box} aria-hidden className={props.className}>
      <div className="relative aspect-square max-md:sticky max-md:top-[max(var(--pad),calc(50svh-min(100vw-2*var(--pad),28rem)/2))]">
        <div
          className="-translate-1/2 pointer-events-none absolute top-1/2 left-1/2 -z-10 aspect-square [mask-image:radial-gradient(closest-side,black_55%,transparent)]"
          style={{ width: `${BLEED * 100}%` }}
        >
          <canvas ref={dotLayer} className="absolute inset-0 size-full" />
          <canvas ref={lineLayer} className="absolute inset-0 size-full" />
          <Callout ref={callout} reveal={reveal} time={time} />
        </div>
      </div>
      <div className="h-[80svh] motion-reduce:hidden md:hidden" />
    </div>
  );
}

interface CalloutProps {
  ref: Ref<HTMLDivElement>;
  reveal: MotionValue<number>;
  time: string;
}

function Callout(props: CalloutProps) {
  const r = props.reveal;
  const ping = {
    scale: useTransform(r, [0, 0.4], [1, 2.6]),
    opacity: useTransform(r, [0, 0.05, 0.4], [0, 0.7, 0]),
  };
  const line = useTransform(r, [0.05, 0.35], [0, 1]);
  const place = {
    opacity: useTransform(r, [0.3, 0.6], [0, 1]),
    y: useTransform(r, [0.3, 0.6], [6, 0]),
  };
  const time = {
    opacity: useTransform(r, [0.5, 0.8], [0, 1]),
    y: useTransform(r, [0.5, 0.8], [-6, 0]),
  };

  // both rows share a height, so the joint between them sits exactly where the leader ends
  const row =
    "whitespace-pre px-2.5 py-1.5 text-[0.9375rem] tabular-nums leading-none tracking-wide";

  return (
    <div ref={props.ref} className="absolute top-0 left-0">
      <motion.span
        className="-translate-1/2 absolute size-[calc(var(--r)*2)] rounded-full border border-accent-strong"
        style={ping}
      />
      <div className="absolute translate-x-[calc(var(--r)*0.7071)] -translate-y-[calc(var(--r)*0.7071)]">
        <svg
          aria-hidden="true"
          className="absolute top-0 left-0 size-px overflow-visible"
        >
          <motion.polyline
            points="0,0 18,-18"
            fill="none"
            className="stroke-accent-strong"
            strokeWidth={1}
            style={{ pathLength: line }}
          />
        </svg>
        <div className="-translate-y-1/2 absolute top-[-1.125rem] left-[1.125rem] flex flex-col">
          <motion.span
            className={`${row} bg-accent-strong font-display font-medium text-neutral-950`}
            style={place}
          >
            {PLACE}
          </motion.span>
          <motion.span
            className={`${row} border-accent-strong border-x border-b bg-background text-foreground/80`}
            style={time}
          >
            {props.time}
          </motion.span>
        </div>
      </div>
    </div>
  );
}
