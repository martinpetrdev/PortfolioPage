"use client";

import { MotionConfig, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { Background } from "@/components/elementary/background";
import {
  animationAt,
  crossMarkAnimation,
  horizontalLineGuideAnimation,
  nameAnimation,
  PHOTO_DELAY,
  photoAnimation,
  verticalLineGuideAnimation,
} from "@/components/hero/animations";
import { cn } from "@/design/utils/className";
import photo from "./me.webp";

const faceFade =
  "mask-[radial-gradient(18cqh_20cqh_at_50%_63%,transparent_35%,black),radial-gradient(closest-side,transparent_20%,black_85%),linear-gradient(transparent_50%,black_50%)] [mask-composite:intersect,add,add]";

interface NameProps {
  className?: string;
  as?: "h1" | "div";
}

function NameText(props: NameProps) {
  const Tag = props.as ?? "div";

  return (
    <Tag
      aria-hidden={Tag === "div" || undefined}
      className={cn(
        "absolute inset-0 flex flex-col justify-between p-(--pad) font-display font-semibold leading-none tracking-[-0.02em] text-(length:--name) *:ml-[-0.074em] *:[text-box:trim-both_cap_alphabetic]",
        props.className,
      )}
    >
      <span>Martin</span>
      <span>
        <span className="mr-[-0.045em]">P</span>etr
      </span>
    </Tag>
  );
}

function LineGuides() {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 ${faceFade} *:absolute *:bg-foreground/15`}
    >
      <motion.div
        className="inset-x-0 top-[calc(var(--pad)-1px)] h-px"
        {...horizontalLineGuideAnimation(0)}
      />
      <motion.div
        className="inset-x-0 top-[calc(var(--pad)+var(--name)*0.675)] h-px"
        {...horizontalLineGuideAnimation(1)}
      />
      <motion.div
        className="inset-x-0 bottom-[calc(var(--pad)+var(--cap))] h-px"
        {...horizontalLineGuideAnimation(2)}
      />
      <motion.div
        className="inset-x-0 bottom-[calc(var(--pad)-1px)] h-px"
        {...horizontalLineGuideAnimation(3)}
      />
      <motion.div
        className="inset-y-0 left-[calc(var(--pad)-1px)] w-px"
        {...verticalLineGuideAnimation(0)}
      />
      <motion.div
        className="inset-y-0 left-(--end) w-px"
        {...verticalLineGuideAnimation(1)}
      />
      <motion.div
        className="bottom-0 left-[calc(var(--pad)+var(--name)*1.82)] h-[calc(var(--pad)*2+var(--cap))] w-px"
        {...verticalLineGuideAnimation(4, 1)}
      />
    </div>
  );
}

function CrossMarks() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 *:absolute *:size-4 *:-translate-x-1/2 *:bg-[linear-gradient(var(--color-foreground),var(--color-foreground)),linear-gradient(var(--color-foreground),var(--color-foreground))] *:bg-size-[100%_1px,1px_100%] *:bg-center *:bg-no-repeat"
    >
      <motion.div
        className="top-[calc(var(--pad)-0.5px)] left-[calc(var(--pad)-0.5px)] -translate-y-1/2"
        {...crossMarkAnimation(0)}
      />
      <motion.div
        className="top-[calc(var(--pad)-0.5px)] left-[calc(var(--end)+0.5px)] -translate-y-1/2"
        {...crossMarkAnimation(1)}
      />
      <motion.div
        className="bottom-[calc(var(--pad)-0.5px)] left-[calc(var(--pad)-0.5px)] translate-y-1/2"
        {...crossMarkAnimation(2)}
      />
      <motion.div
        className="bottom-[calc(var(--pad)-0.5px)] left-[calc(var(--end)+0.5px)] translate-y-1/2"
        {...crossMarkAnimation(3)}
      />
    </div>
  );
}

function Role() {
  return (
    <motion.p
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      transition={animationAt(2.6, 0.9, [0.16, 1, 0.3, 1])}
      className="absolute right-[calc(100cqw-var(--end))] bottom-(--pad) text-right font-display font-light leading-none tracking-tight text-accent text-[min(calc(var(--name)*0.98/4.05),calc(var(--name)*0.4))] [text-box:trim-both_cap_alphabetic]"
    >
      Software
      <br />
      Engineer
    </motion.p>
  );
}

function Photo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  preload(photo.src, { as: "image", fetchPriority: "high" });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const bg = getComputedStyle(canvas)
      .getPropertyValue("--color-background")
      .trim();
    let shown: HTMLImageElement | null = null;

    const draw = () => {
      const { width: w, height: h } = canvas;
      if (!shown || !w || !h) return;

      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(shown, 0, 0, w, h);

      // Fade the lower body into the background, only where the photo is
      ctx.globalCompositeOperation = "source-atop";

      const fade = ctx.createLinearGradient(0, 0, 0, h);
      fade.addColorStop(0.55, "transparent");
      fade.addColorStop(0.95, bg);
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, w, h);
    };

    const image = new Image();
    image.src = photo.src;

    // Fade in at its place in the intro, or later if the photo isn't there yet
    const introTurn = new Promise((resolve) =>
      setTimeout(resolve, PHOTO_DELAY * 1000),
    );
    Promise.all([image.decode(), introTurn]).then(
      () => {
        shown = image;
        draw();
        setReady(true);
      },
      () => {},
    );

    const resize = new ResizeObserver(([entry]) => {
      canvas.width = Math.round(entry.contentRect.width * devicePixelRatio);
      canvas.height = Math.round(entry.contentRect.height * devicePixelRatio);

      draw();
    });

    resize.observe(canvas);

    return () => resize.disconnect();
  }, []);

  return (
    <motion.div
      className="absolute bottom-0 left-1/2 aspect-2412/2181 h-[min(100%,130cqw)] -translate-x-1/2"
      {...photoAnimation}
      animate={{ opacity: ready ? 1 : 0 }}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Martin Petr"
        className="size-full"
      />
    </motion.div>
  );
}

function Name() {
  return (
    <motion.div className="absolute inset-0" {...nameAnimation}>
      <NameText as="h1" />
    </motion.div>
  );
}

/* Makes the text fade out in the center of the face */
function NamePhotoOverlay() {
  return (
    <motion.div className="absolute inset-0" {...nameAnimation}>
      <NameText
        className={`${faceFade} text-transparent [-webkit-text-stroke:1px_color-mix(in_oklab,var(--color-foreground)_35%,transparent)]`}
      />
    </motion.div>
  );
}

export function MainHero() {
  return (
    <MotionConfig reducedMotion="user">
      <section
        id="hero"
        className="relative h-svh w-full overflow-hidden @container-size [--name:min(calc((100cqw-2*var(--pad))/3.1),calc((100cqh-2*var(--pad))*0.68))] [--pad:1.5rem] [--cap:calc(var(--name)*0.675)] [--end:calc(var(--pad)+var(--name)*2.954)] md:[--pad:3rem]"
      >
        <Background />

        <Name />
        <Photo />
        <NamePhotoOverlay />

        <LineGuides />
        <CrossMarks />

        <Role />
      </section>
    </MotionConfig>
  );
}
