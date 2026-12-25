import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/Card";
import { TagInput } from "@/components/ui/TagInput";
import { CategoryPicker } from "@/components/widgets/CategoryPicker";
import { useSettings } from "@/hooks/useSettings";

export function AiExclusions() {
  const { t } = useTranslation();
  const { settings, patch } = useSettings();
  const { excludedExtensions, excludedCategories } = settings.ai;
  return (
    <Card title={t("ai.exclusions")} description={t("ai.exclusionsHint")}>
      <div className="space-y-3">
        <div>
          <p className="mb-1 text-text2">{t("nav.extensions")}</p>
          <TagInput
            values={excludedExtensions}
            label={t("ai.excludedExtensions")}
            placeholder="pdf"
            normalize={(v) => v.trim().replace(/^\./, "").toLowerCase()}
            onChange={(v) => patch("ai", { excludedExtensions: v })}
          />
        </div>
        <div>
          <p className="mb-1 text-text2">{t("nav.categories")}</p>
          <CategoryPicker
            values={excludedCategories}
            label={t("ai.excludedCategories")}
            onChange={(v) => patch("ai", { excludedCategories: v })}
          />
        </div>
      </div>
    </Card>
  );
}
