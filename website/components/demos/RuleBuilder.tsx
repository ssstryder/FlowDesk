"use client";
import { Plus, X } from "lucide-react";
import * as m from "motion/react-m";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Motion } from "@/components/animations/Motion";
import { KindIcon } from "@/components/product/FileIcon";
import { Folder } from "@/components/product/Folder";
import { kindOf } from "@/content/files";
import { matchesRule, type RuleCondition, type RuleField, type RuleOp } from "@/lib/rules";

const FILES = ["invoice_2026.pdf", "Invoice March.pdf", "invoice_scan.png", "report_q2.pdf", "report_final.docx", "IMG_4821.jpg", "archive.zip"];
const FIELDS: RuleField[] = ["extension", "name"];
const OPS: RuleOp[] = ["equals", "contains", "startsWith", "endsWith"];
const DESTINATIONS = [
  ["finance", "invoices"],
  ["documents", "work"],
  ["documents", "university"],
] as const;

export default function RuleBuilder() {
  const t = useTranslations("rules");
  const cat = useTranslations("cat");
  const [conditions, setConditions] = useState<RuleCondition[]>([
    { field: "extension", op: "equals", value: "pdf" },
    { field: "name", op: "contains", value: "invoice" },
  ]);
  const [match, setMatch] = useState<"all" | "any">("all");
  const [dest, setDest] = useState(0);
  const patch = (i: number, p: Partial<RuleCondition>) => setConditions((cs) => cs.map((c, k) => (k === i ? { ...c, ...p } : c)));
  const caught = FILES.filter((f) => matchesRule(f, conditions, match));
  const rest = FILES.filter((f) => !caught.includes(f));
  const [parent, child] = DESTINATIONS[dest]!;
  return (
    <Motion>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[1.25fr_1fr]" data-testid="rules">
        <div className="panel p-6 sm:p-9">
          <div className="space-y-4 text-[1.375rem] font-medium tracking-[-0.02em]">
            <p className="text-ink3">{t("when")}</p>
            {conditions.map((c, i) => (
              <div key={i}>
                {i > 0 && (
                  <select aria-label={t("match")} value={match} onChange={(e) => setMatch(e.target.value as "all" | "any")} className="field mb-4">
                    <option value="all">{t("and")}</option>
                    <option value="any">{t("or")}</option>
                  </select>
                )}
                <Condition condition={c} onChange={(p) => patch(i, p)} />
              </div>
            ))}
            <button
              type="button"
              className="btn btn-glass"
              onClick={() => setConditions((cs) => (cs.length > 1 ? cs.slice(0, 1) : [...cs, { field: "name", op: "contains", value: "invoice" }]))}
            >
              {conditions.length > 1 ? <X size={16} aria-hidden /> : <Plus size={16} aria-hidden />}
              {conditions.length > 1 ? t("remove") : t("add")}
            </button>
            <p className="pt-2 text-ink3">{t("then")}</p>
            <select aria-label={t("destination")} value={dest} onChange={(e) => setDest(Number(e.target.value))} className="field w-full sm:w-auto">
              {DESTINATIONS.map(([a, b], i) => (
                <option key={b} value={i}>
                  {cat(a)} / {cat(b)}
                </option>
              ))}
            </select>
          </div>
          <p className="small mt-7 text-ink3">{t("hint")}</p>
        </div>
        <div className="panel flex min-h-[440px] flex-col p-6">
          <div className="flex items-center gap-3">
            <Folder size={40} open={caught.length > 0} />
            <div>
              <p className="font-medium">
                {cat(parent)} / {cat(child)}
              </p>
              <p role="status" className="small text-ink2">
                {t("result", { count: caught.length })}
              </p>
            </div>
          </div>
          <ul className="mt-4 min-h-12 space-y-1.5" data-testid="rule-matches">
            {caught.map((f) => (
              <Row key={f} name={f} on />
            ))}
          </ul>
          <p className="small mt-6 border-t border-line pt-4 text-ink3">{t("stays")}</p>
          <ul className="mt-2 space-y-1.5">
            {rest.map((f) => (
              <Row key={f} name={f} />
            ))}
          </ul>
        </div>
      </div>
    </Motion>
  );
}

function Condition({ condition: c, onChange }: { condition: RuleCondition; onChange: (p: Partial<RuleCondition>) => void }) {
  const t = useTranslations("rules");
  const id = useId();
  return (
    <div className="flex flex-wrap gap-2">
      <select aria-label={t("field")} value={c.field} onChange={(e) => onChange({ field: e.target.value as RuleField })} className="field max-sm:flex-1">
        {FIELDS.map((f) => (
          <option key={f} value={f}>
            {t(`fields.${f}`)}
          </option>
        ))}
      </select>
      <select aria-label={t("op")} value={c.op} onChange={(e) => onChange({ op: e.target.value as RuleOp })} className="field max-sm:flex-1">
        {OPS.map((o) => (
          <option key={o} value={o}>
            {t(`ops.${o}`)}
          </option>
        ))}
      </select>
      <input id={id} aria-label={t("value")} value={c.value} maxLength={40} spellCheck={false} autoComplete="off" onChange={(e) => onChange({ value: e.target.value })} className="field w-full font-mono text-link sm:w-40" />
    </div>
  );
}
const Row = ({ name, on }: { name: string; on?: boolean }) => (
  <m.li layoutId={`rule-${name}`} className={`flex items-center gap-2.5 rounded-[10px] border px-3 py-2 font-mono text-sm ${on ? "border-primary/60 bg-primary/12" : "border-line text-ink2"}`}>
    <KindIcon kind={kindOf(name)} />
    <span className="truncate">{name}</span>
  </m.li>
);
