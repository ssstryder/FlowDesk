import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { useRuleConflicts } from "@/hooks/queries";
import { useFormat } from "@/hooks/useFormat";
import type { Rule } from "@/types/ipc";

export function RuleConflicts({ rules }: { rules: Rule[] }) {
  const { t } = useTranslation();
  const f = useFormat();
  const { data } = useRuleConflicts();
  if (!data?.length) return null;
  const name = (id: string) => rules.find((r) => r.id === id)?.name ?? id;
  return (
    <Notice tone="warning" title={t("rules.conflicts")}>
      <p>{t("rules.conflictsHint")}</p>
      <ul className="mt-1 space-y-1">
        {data.map((c) => (
          <li key={`${c.ruleA}-${c.ruleB}`}>
            {t("rules.conflict", { a: name(c.ruleA), b: name(c.ruleB) })}{" "}
            {t("common.files", { count: c.fileCount, n: f.num(c.fileCount) })}
            {c.sample.length > 0 && <span className="text-text3"> ({c.sample.slice(0, 3).join(", ")})</span>}
          </li>
        ))}
      </ul>
    </Notice>
  );
}
