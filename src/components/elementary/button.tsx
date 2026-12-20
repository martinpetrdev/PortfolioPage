import type { ComponentProps } from "react";
import { cn } from "@/design/utils/className";

type ButtonVariant = "accent" | "outline" | "ghost" | "text";

const base =
  "group inline-flex items-center gap-2 font-display font-medium cursor-pointer transition-[translate,box-shadow,background-color,border-color,color,text-decoration-color] duration-150 ease-out motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:opacity-50 disabled:pointer-events-none";

const pill = "h-12 px-6 rounded-full";

const extruded =
  "relative before:absolute before:-inset-1 before:rounded-full before:content-[''] shadow-[3px_3px_0_var(--color-orange-lip)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_var(--color-orange-lip)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none";

const variants: Record<ButtonVariant, string> = {
  accent: cn(pill, extruded, "grain bg-accent-strong text-neutral-950"),
  outline: cn(
    pill,
    "border-2 border-neutral-700 text-foreground hover:border-neutral-500 active:translate-y-px",
  ),
  ghost: cn(pill, "text-accent hover:bg-accent/10"),
  text: "text-foreground underline decoration-2 decoration-accent/30 underline-offset-4 hover:decoration-accent",
};

export function buttonVariants(
  variant: ButtonVariant = "accent",
  className?: string,
) {
  return cn(base, variants[variant], className);
}

interface ButtonProps extends ComponentProps<"button"> {
  variant?: ButtonVariant;
}

export function Button(props: ButtonProps) {
  return (
    <button
      {...props}
      type={props.type ?? "button"}
      className={buttonVariants(props.variant, props.className)}
    >
      {props.children}
    </button>
  );
}
