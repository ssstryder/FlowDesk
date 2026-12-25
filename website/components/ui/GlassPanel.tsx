import clsx from "clsx";
import type { ComponentProps } from "react";

export const GlassPanel = ({ className, ...props }: ComponentProps<"div">) => (
  <div className={clsx("panel", className)} {...props} />
);
