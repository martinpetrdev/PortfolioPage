"use client";

import { MotionConfig, motion } from "motion/react";
import Image, { getImageProps } from "next/image";
import {
  animationAt,
  crossMarkAnimation,
  horizontalLineGuideAnimation,
  photoAnimation,
  verticalLineGuideAnimation,
} from "@/components/hero/animations";
import { cn } from "@/design/utils/className";

function getPhotoProps() {
  return { src: "/graphics/me_edited.png", width: 2412, height: 2181 };
}

function getPhotoMask() {
  return getImageProps({
    ...getPhotoProps(),
    width: 1200,
    height: 1085,
    alt: "",
  });
}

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
  return (
    <motion.div
      className="absolute bottom-0 left-1/2 aspect-2412/2181 h-full -translate-x-1/2"
      {...photoAnimation}
    >
      <Image
        {...getPhotoProps()}
        alt="Martin Petr"
        preload
        sizes="(min-width: 768px) 70vw, 200vw"
        className="size-full grayscale contrast-110"
      />

      <div
        className="absolute inset-0 bg-linear-to-b from-transparent from-55% to-background to-95% mask-size-[100%_100%]"
        style={{ maskImage: `url(${getPhotoMask().props.src})` }}
      />
    </motion.div>
  );
}

function Background() {
  return (
    <div className="grain-strong pointer-events-none absolute inset-0 opacity-15 mix-blend-overlay" />
  );
}

function Name() {
  return (
    <motion.div
      className="absolute inset-0"
      initial={{ opacity: 0, filter: "blur(16px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      transition={animationAt(0.9, 1)}
    >
      <NameText as="h1" />
    </motion.div>
  );
}

/* Makes the text fade out in the center of the face */
function NamePhotoOverlay() {
  return (
    <motion.div className="absolute inset-0" {...photoAnimation}>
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
        className="relative h-dvh w-full overflow-hidden @container-size [--name:min(calc((100cqw-2*var(--pad))/3.1),calc((100cqh-2*var(--pad))*0.68))] [--pad:1.5rem] [--cap:calc(var(--name)*0.675)] [--end:calc(var(--pad)+var(--name)*2.954)] md:[--pad:3rem]"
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
