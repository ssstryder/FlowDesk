import clsx from "clsx";

const GLOWS = {
  hero: "radial-gradient(48% 52% at 76% 46%, var(--glow-1), transparent 72%), radial-gradient(38% 42% at 96% 78%, var(--glow-2), transparent 72%), radial-gradient(40% 34% at 8% 96%, var(--glow-1), transparent 75%)",
  final: "radial-gradient(46% 62% at 50% 44%, var(--glow-1), transparent 72%), radial-gradient(60% 40% at 50% 104%, var(--glow-2), transparent 74%)",
  quiet: "radial-gradient(60% 60% at 82% 0%, color-mix(in srgb, var(--glow-1) 45%, transparent), transparent 70%)",
};
/** Ambient light. Strong at the start and the end of the page, quiet or absent everywhere people read. */
export const AmbientBackground = ({ variant, className }: { variant: keyof typeof GLOWS; className?: string }) => (
  <div aria-hidden className={clsx("pointer-events-none absolute inset-0 -z-10", variant !== "quiet" && "grain", className)} style={{ background: GLOWS[variant] }} />
);
