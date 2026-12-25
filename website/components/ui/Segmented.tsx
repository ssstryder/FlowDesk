"use client";
import clsx from "clsx";
import type { ReactNode } from "react";

/** One choice out of a few, as a real radio group: arrow keys work without extra code. */
export function Segmented<T extends string>({
  name,
  legend,
  value,
  options,
  onChange,
  className,
}: {
  name: string;
  legend: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <fieldset className={clsx("min-w-0", className)}>
      <legend className="sr-only">{legend}</legend>
      <div className="inline-flex max-w-full flex-wrap gap-1 rounded-[13px] border border-line bg-glass p-1">
        {options.map((o) => (
          <label
            key={o.value}
            className={clsx(
              "relative flex min-h-10 cursor-pointer items-center rounded-[9px] px-3.5 text-[0.9375rem] font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-link",
              o.value === value ? "bg-glass2 text-ink shadow-[var(--edge)] ring-1 ring-line2" : "text-ink2 hover:text-ink",
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={o.value === value}
              onChange={() => onChange(o.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
