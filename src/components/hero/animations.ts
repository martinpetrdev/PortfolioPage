import type { Easing } from "motion/react";

const ANIMATION_SPEED = 1.5;

export const animationEasing: Easing = [0.65, 0, 0.35, 1];

export const animationAt = (
  delay: number,
  duration = 0.9,
  ease: Easing = animationEasing,
) => ({
  delay: delay / ANIMATION_SPEED,
  duration: duration / ANIMATION_SPEED,
  ease,
});

export const horizontalLineGuideAnimation = (i: number) => ({
  initial: { scaleX: 0 },
  animate: { scaleX: 1 },
  transition: animationAt(0.15 + i * 0.08),
  style: { originX: 0 },
});

export const verticalLineGuideAnimation = (i: number, originY = 0) => ({
  initial: { scaleY: 0 },
  animate: { scaleY: 1 },
  transition: animationAt(0.15 + i * 0.08),
  style: { originY },
});

export const crossMarkAnimation = (i: number) => ({
  initial: { opacity: 0, scale: 0.4 },
  animate: { opacity: 0.6, scale: 1 },
  transition: animationAt(0.95 + i * 0.06, 0.5),
});

/* Seconds into the intro, the photo waits for this and for its own loading */
export const PHOTO_DELAY = 1.8 / ANIMATION_SPEED;

export const photoAnimation = {
  initial: { opacity: 0 },
  transition: animationAt(0, 1.2),
  style: { willChange: "opacity" },
};

export const nameAnimation = {
  initial: { opacity: 0, filter: "blur(16px)" },
  animate: { opacity: 1, filter: "blur(0px)" },
  transition: animationAt(0.9, 1),
};
