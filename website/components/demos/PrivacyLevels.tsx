"use client";
import clsx from "clsx";
import { ArrowUpRight, Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

const LEVELS = ["l0", "l1", "l2", "l3"] as const;
const FIELDS = [
  { key: "path", from: 99 },
  { key: "name", from: 1 },
  { key: "metadata", from: 1 },
  { key: "excerpt", from: 2 },
  { key: "full", from: 3 },
] as const;

export function PrivacyLevels() {
  const t = useTranslations("security");
  const [level, setLevel] = useState(0);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14" data-testid="privacy">
      <fieldset>
        <legend className="sr-only">{t("level")}</legend>
        <div className="divide-y divide-line border-y border-line">
          {LEVELS.map((l, i) => (
            <label key={l} className="flex cursor-pointer gap-4 py-4">
              <input type="radio" name="privacy-level" checked={level === i} onChange={() => setLevel(i)} className="mt-1 size-5 shrink-0 accent-[#7c4deb]" />
              <span>
                <span className="block font-semibold tracking-[-0.015em]">{t(`levels.${l}.name`)}</span>
                <span className={clsx("block text-[0.9375rem]", level === i ? "text-ink2" : "text-ink3")}>{t(`levels.${l}.text`)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <ul aria-live="polite" className="space-y-2">
          {FIELDS.map((f) => {
            const sent = level >= f.from;
            return (
              <li key={f.key} className={clsx("flex min-h-14 items-center justify-between gap-4 rounded-xl border px-4 transition-colors duration-300", sent ? "border-warn/50 bg-warn/10" : "border-line bg-glass")}>
                <span className="font-medium">{t(`fields.${f.key}`)}</span>
                <span className={clsx("flex items-center gap-1.5 text-sm", sent ? "text-warn-text" : "text-ok-text")}>
                  {sent ? <ArrowUpRight size={15} aria-hidden /> : <Lock size={14} aria-hidden />}
                  {sent ? t("sent") : t("kept")}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="small mt-4 text-ink3">{t("caveat")}</p>
      </div>
    </div>
  );
}
