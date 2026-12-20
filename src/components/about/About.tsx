"use client";

import {
  MotionConfig,
  type MotionValue,
  motion,
  useScroll,
  useTransform,
} from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { DotGlobe } from "@/components/about/DotGlobe";
import { Background } from "@/components/elementary/background";
import { animationAt } from "@/components/hero/animations";
import { cn } from "@/design/utils/className";

const STATEMENT =
  "I design, build, secure and ship software, and I fix it when it breaks. I'm building healthcare AI at Oscillator Labs right now. Top 5 in Tour de App, twice.";
const ACCENT_WORDS = new Set(["twice."]);

// Proof first, age last: read after the work, "19" lands as a surprise rather than a caveat.
const BIO =
  "I've been building my own projects for years, and shipping production code professionally for the last year and a half. At Oscillator Labs I build speech-to-text with speaker diarization and ship it on Azure. I use AI daily, but I still write most of my code by hand. ";
const BIO_KICKER = "I’m 19 years old.";

// Each word has its own slice of scroll progress dependent on its length
// to make the fill move at a constant speed per character
const WORDS = (() => {
  let at = 0;

  return STATEMENT.split(" ").map((text, i) => {
    const start = at / STATEMENT.length;
    at += text.length + 1;

    const end = Math.min(1, (at - 1) / STATEMENT.length);

    return {
      text,
      id: `${i}-${text}`,
      accent: ACCENT_WORDS.has(text),
      range: [start, end] as [number, number],
    };
  });
})();

// Bleed past the word box so ascenders, descenders and side bearings are never clipped.
const CLIP_FROM = "inset(-0.3em 105% -0.3em -5%)";
const CLIP_FULL = "inset(-0.3em -5% -0.3em -5%)";
const CLIP_TO = "inset(-0.3em -5% -0.3em 105%)";

const outline =
  "text-transparent [-webkit-text-stroke:1px_color-mix(in_oklab,var(--color-foreground)_30%,transparent)]";

const crossMark =
  "absolute size-4 -translate-x-1/2 -translate-y-1/2 bg-[linear-gradient(var(--color-foreground),var(--color-foreground)),linear-gradient(var(--color-foreground),var(--color-foreground))] bg-size-[100%_1px,1px_100%] bg-center bg-no-repeat";

const inView = { once: true, margin: "0px 0px -10% 0px" } as const;

/* Zero-size inline-block: its top edge sits exactly on the line's baseline. */
function Baseline() {
  return <span data-baseline aria-hidden className="inline-block size-0" />;
}

interface WordProps {
  text: string;
  progress: MotionValue<number>;
  range: [number, number];
  accent: boolean;
}

function Word(props: WordProps) {
  // Ink wipes in left to right while the outline is wiped away from the same edge,
  // so the 1px stroke never peeks out as a halo around filled letters.
  const fill = useTransform(props.progress, props.range, [
    CLIP_FROM,
    CLIP_FULL,
  ]);
  const rest = useTransform(props.progress, props.range, [CLIP_FULL, CLIP_TO]);
  const ink = props.accent ? "text-accent-strong" : "text-foreground";

  // Reduced motion is handled in CSS (not useReducedMotion) so server and client render the
  // same markup: the filled copy shows whole and the outline copy is hidden.
  return (
    <span className="relative inline-block">
      <motion.span
        style={{ clipPath: rest }}
        className={cn(outline, "motion-reduce:invisible")}
      >
        {props.text}
      </motion.span>
      <Baseline />
      <motion.span
        aria-hidden
        style={{ clipPath: fill }}
        className={cn("absolute inset-0 motion-reduce:[clip-path:none]!", ink)}
      >
        {props.text}
      </motion.span>
    </span>
  );
}

function useGuideFit(ref: React.RefObject<HTMLParagraphElement | null>) {
  useLayoutEffect(() => {
    const p = ref.current;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!p || !ctx) return;

    const words = [...p.children] as HTMLElement[];
    const text = (w: HTMLElement) => w.dataset.text ?? "";
    const setSize = (px: string) => {
      p.style.fontSize = px;

      const style = getComputedStyle(p);

      ctx.font = style.font;
      ctx.letterSpacing = style.letterSpacing;

      alignLeft();
    };

    const alignLeft = () => {
      const glyphs = words.map((w) => w.firstElementChild as HTMLElement);
      for (const g of glyphs) g.style.marginLeft = "";

      for (let pass = 0; pass < 10; pass++) {
        let changed = false;
        let prevTop = Number.NEGATIVE_INFINITY;

        words.forEach((word, i) => {
          const glyph = glyphs[i];

          if (word.offsetTop > prevTop + 1 && !glyph.style.marginLeft) {
            glyph.style.marginLeft = `${ctx.measureText(text(word)).actualBoundingBoxLeft}px`;
            changed = true;
          }

          prevTop = word.offsetTop;
        });

        if (!changed) break;
      }
    };

    // Right edge of the ink of each line's last word, relative to the paragraph.
    const longestLine = () => {
      const left = p.getBoundingClientRect().left;
      let max = 0;

      words.forEach((w, i) => {
        const next = words[i + 1];
        if (next && next.offsetTop === w.offsetTop) return;

        const box = (w.firstElementChild ?? w).getBoundingClientRect();

        max = Math.max(
          max,
          box.left + ctx.measureText(text(w)).actualBoundingBoxRight - left,
        );
      });

      return max;
    };

    const fit = () => {
      p.style.fontSize = "";

      const base = Number.parseFloat(getComputedStyle(p).fontSize);
      const target = p.clientWidth;
      let size = base;
      let best = { size: base, gap: Number.POSITIVE_INFINITY };

      // Growing the text re-wraps it, so iterate and keep the size whose longest line
      // comes closest to the guide without crossing it.
      for (let i = 0; i < 8; i++) {
        setSize(`${size}px`);

        const line = longestLine();
        const gap = target - line;

        if (gap >= 0 && gap < best.gap) best = { size, gap };
        if (Math.abs(gap) < 0.5) break;

        size = Math.min(
          base * 1.25,
          Math.max(base * 0.85, size * (target / line)),
        );
      }

      setSize(`${best.size}px`);

      // Trim the box to the first line's cap height and the last line's baseline, measured
      // in the DOM. CSS text-box-trim does this too, but Chrome lays it out inconsistently
      // after the edits above.
      p.style.marginTop = "0px";
      p.style.marginBottom = "0px";

      const probes = p.querySelectorAll("[data-baseline]");
      const box = p.getBoundingClientRect();
      const firstBaseline = probes[0].getBoundingClientRect().top;
      const lastBaseline =
        probes[probes.length - 1].getBoundingClientRect().top;
      const cap = ctx.measureText("H").actualBoundingBoxAscent;

      p.style.marginTop = `${box.top - (firstBaseline - cap)}px`;
      p.style.marginBottom = `${lastBaseline - box.bottom}px`;
    };

    let width = 0;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === width) return;

      width = entry.contentRect.width;

      fit();
    });

    observer.observe(p);

    // Re-measure once the real font replaces the fallback; line breaks and bearings both change.
    document.fonts.addEventListener("loadingdone", fit);
    document.fonts.ready.then(fit);

    return () => {
      observer.disconnect();

      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [ref]);
}

function Statement() {
  const ref = useRef<HTMLParagraphElement>(null);

  useGuideFit(ref);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.65", "end 0.35"],
  });

  return (
    <p
      ref={ref}
      className="font-display font-semibold leading-[1.04] tracking-[-0.025em] text-(length:--statement)"
    >
      {WORDS.map(({ text, id, range, accent }) => (
        <span key={id} data-text={text}>
          <Word
            text={text}
            progress={scrollYProgress}
            range={range}
            accent={accent}
          />{" "}
        </span>
      ))}
    </p>
  );
}

/* Full-bleed hairline, drawn left to right like the hero guides. */
function Rule(props: { i: number; className: string }) {
  return (
    <motion.div
      aria-hidden
      className={cn(
        "absolute left-[calc(-1*var(--pad))] h-px w-[calc(100cqw+2*var(--pad))] bg-foreground/15",
        props.className,
      )}
      style={{ originX: 0 }}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={inView}
      transition={animationAt(props.i * 0.08, 1.4)}
    />
  );
}

/* Crosshairs where the rules meet the start and end guides, offset half a pixel onto the lines. */
const CORNERS = [
  "top-[-0.5px] left-[-0.5px]",
  "top-[-0.5px] left-[calc(var(--end)-var(--pad)+0.5px)]",
  "top-[calc(100%+0.5px)] left-[-0.5px]",
  "top-[calc(100%+0.5px)] left-[calc(var(--end)-var(--pad)+0.5px)]",
];

function Crosses() {
  return CORNERS.map((corner, i) => (
    <motion.div
      key={corner}
      aria-hidden
      className={cn(crossMark, corner)}
      initial={{ opacity: 0, scale: 0.4 }}
      whileInView={{ opacity: 0.6, scale: 1 }}
      viewport={inView}
      transition={animationAt(0.7 + i * 0.06, 0.5)}
    />
  ));
}

/* Continue the hero's two full-height guides, fading out toward the section end. */
function Guides() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 *:absolute *:inset-y-0 *:w-px *:bg-linear-to-b *:from-foreground/15 *:from-60% *:to-transparent"
    >
      <div className="left-[calc(var(--pad)-1px)]" />
      <div className="left-(--end)" />
    </div>
  );
}

function Bio() {
  return (
    <motion.p
      className="max-w-[46ch] text-(length:--bio) text-muted leading-[1.55] text-pretty md:pr-(--pad)"
      initial={{ opacity: 0, y: 6 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={inView}
      transition={animationAt(0.8, 0.8, [0.16, 1, 0.3, 1])}
    >
      {BIO}
      <span className="text-foreground">{BIO_KICKER}</span>
    </motion.p>
  );
}

export function About() {
  return (
    <MotionConfig reducedMotion="user">
      <section
        id="about"
        aria-labelledby="about-title"
        className="@container relative overflow-x-clip px-(--pad) pt-[calc(var(--pad)*3)] pb-[calc(var(--pad)*4)] [--end:calc(var(--pad)+var(--name)*2.954)] [--name:min(calc(100cqw/3.1),calc((100svh-2*var(--pad))*0.68))] [--pad:1.5rem] [--split:calc(var(--pad)+var(--name)*1.82)] [--bio:max(1.125rem,calc(var(--name)*0.056))] [--statement:max(1.75rem,calc(var(--name)*0.155))] md:[--pad:3rem]"
      >
        <h2 id="about-title" className="sr-only">
          About me
        </h2>
        <Background />
        <Guides />

        {/* Rules sit exactly on the statement's cap height and last baseline, like the hero's name guides. */}
        <div className="relative flow-root w-[calc(var(--end)-var(--pad))]">
          <Statement />
          <Rule i={0} className="-top-px" />
          <Rule i={1} className="-bottom-px" />
          <Crosses />
        </div>

        {/* bio on the left, the globe in the role column (under "Software Engineer") */}
        <div className="mt-[calc(var(--pad)*2)] grid gap-(--pad) md:grid-cols-[calc(var(--split)-var(--pad))_calc(var(--end)-var(--split))] md:gap-0">
          <Bio />
          <DotGlobe className="mx-auto w-full max-w-[min(100%,28rem)] text-foreground md:mr-0" />
        </div>
      </section>
    </MotionConfig>
  );
}
