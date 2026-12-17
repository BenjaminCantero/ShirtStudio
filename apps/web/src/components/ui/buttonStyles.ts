export type ButtonVariant = "primary" | "glow" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all duration-200 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-strong active:bg-primary-strong",
  /** CTA principal con halo violeta que se intensifica en hover. */
  glow: "bg-primary text-on-primary hover:bg-primary-fixed glow-primary",
  secondary:
    "bg-transparent text-on-surface border border-outline hover:bg-surface-high hover:border-outline-strong active:bg-surface-highest",
  ghost:
    "bg-transparent text-on-surface-variant hover:bg-surface-high hover:text-on-surface active:bg-surface-highest",
  danger:
    "bg-transparent text-error-fg border border-error/50 hover:bg-error/10 active:bg-error/20",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
  lg: "px-7 py-3.5 text-sm tracking-wide rounded-xl",
};

/** Clases de botón compartidas por <Button> y <LinkButton>. */
export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md") {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]}`;
}
