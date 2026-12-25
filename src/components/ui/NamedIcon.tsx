import type { LucideProps } from "lucide-react";
import { createElement } from "react";
import { iconFor } from "@/lib/icons";

/** Icon chosen by the name stored with a location or category. */
export const NamedIcon = ({ name, ...props }: Omit<LucideProps, "ref" | "name"> & { name: string | undefined }) =>
  createElement(iconFor(name), { "aria-hidden": true, ...props });
