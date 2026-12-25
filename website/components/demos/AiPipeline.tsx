"use client";
import clsx from "clsx";
import { useTranslations } from "next-intl";
import { useState, type CSSProperties } from "react";
import { FileSheet } from "@/components/product/FileIcon";
import { Segmented } from "@/components/ui/Segmented";

const EXAMPLES = { invoice: "invoice_2026.pdf", shot: "IMG_4821.png", project: "project_final.docx" } as const;
type Example = keyof typeof EXAMPLES;

export function AiPipeline() {
  const t = useTranslations("ai");
  const [ex, setEx] = useState<Example>("invoice");
  // In these examples only the vaguely named document needs a second opinion.
  const asksAi = ex === "project";
  const steps = [
    { key: "file", value: t(`examples.${ex}.type`) },
    { key: "local", value: t(`examples.${ex}.type`) },
    { key: "context", value: t(`examples.${ex}.context`) },
    { key: "gemini", value: asksAi ? t("asked") : t("notNeeded") },
    { key: "category", value: t(`examples.${ex}.category`) },
  ] as const;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<Example>
          name="ai-example"
          legend={t("choose")}
          value={ex}
          onChange={setEx}
          options={(Object.keys(EXAMPLES) as Example[]).map((v) => ({ value: v, label: <span className="font-mono text-sm">{EXAMPLES[v]}</span> }))}
        />
        <span className="small text-ink3">{t("example")}</span>
      </div>
      <ol aria-live="polite" className="relative mt-10 grid grid-cols-[minmax(0,1fr)] gap-7 lg:grid-cols-[.8fr_1fr_1fr_1fr_1.35fr] lg:gap-5">
        <span aria-hidden className="absolute top-4 bottom-10 left-[31px] w-px bg-line2 lg:top-[31px] lg:right-[22%] lg:bottom-auto lg:left-8 lg:h-px lg:w-auto" />
        {steps.map((s, i) => {
          const skipped = s.key === "gemini" && !asksAi;
          const last = s.key === "category";
          return (
            <li key={s.key} className="relative flex items-start gap-5 lg:block">
              <span
                key={ex}
                aria-hidden
                className={clsx(
                  "rise-in grid size-[62px] shrink-0 place-items-center rounded-2xl border bg-bg2",
                  skipped ? "border-dashed border-line2" : last ? "border-transparent bg-[image:var(--action)]" : "border-line2",
                )}
                style={{ "--d": `${i * 0.13}s` } as CSSProperties}
              >
                {s.key === "file" ? <FileSheet name={EXAMPLES[ex]} size={34} /> : <StepGlyph kind={s.key} dim={skipped} />}
              </span>
              <div className="lg:mt-4">
                <p className="text-sm text-ink3">{t(`steps.${s.key}`)}</p>
                <p className={clsx("mt-0.5 leading-snug font-medium", last && "text-lg tracking-[-0.02em]", skipped && "text-ink3")}>{s.value}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Line glyphs drawn for this diagram: strands that go from tangled to parallel, like the rest of the brand. */
function StepGlyph({ kind, dim }: { kind: "local" | "context" | "gemini" | "category"; dim: boolean }) {
  const d = {
    local: ["M4 9c5 7 9-7 20 0", "M4 14c7-9 8 9 20 0", "M4 19c5-8 11 6 20 0"],
    context: ["M4 9c6 4 10-2 20 0", "M4 14c7-4 9 3 20 0", "M4 19c6-3 11 1 20 0"],
    gemini: ["M14 3c1 7 4 10 11 11-7 1-10 4-11 11-1-7-4-10-11-11 7-1 10-4 11-11Z"],
    category: ["M4 9h20", "M4 14h20", "M4 19h20"],
  }[kind];
  return (
    <svg width="30" height="30" viewBox="0 0 28 28" fill="none" stroke={kind === "category" ? "#fff" : dim ? "var(--text-muted)" : "var(--link)"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {d.map((p) => (
        <path key={p} d={p} />
      ))}
    </svg>
  );
}
