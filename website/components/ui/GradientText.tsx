import type { ReactNode } from "react";

/** Reserved for the brand promise. Don't use it on ordinary headings. */
export const GradientText = ({ children }: { children: ReactNode }) => (
  <span className="gradient-text inline-block">{children}</span>
);
