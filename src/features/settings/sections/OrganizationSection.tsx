import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/Button";
import { Card, Row } from "@/components/ui/Card";
import { Slider } from "@/components/ui/Fields";
import { useFormat } from "@/hooks/useFormat";
import { useSettings } from "@/hooks/useSettings";
import { NumberRow, SelectRow, SwitchRow } from "../SettingRows";

export function OrganizationSection() {
  const { t } = useTranslation();
  const f = useFormat();
  const navigate = useNavigate();
  const { settings, patch } = useSettings();
  const o = settings.organization;
  return (
    <>
      <Card title={t("settings.organization.folders")}>
        <NumberRow
          label={t("settings.organization.maxDepth")}
          hint={t("settings.organization.maxDepthHint")}
          value={o.maxDepth}
          min={1}
          max={6}
          onChange={(maxDepth) => patch("organization", { maxDepth })}
        />
        <NumberRow
          label={t("settings.organization.minFiles")}
          hint={t("settings.organization.minFilesHint")}
          value={o.minFilesForSubfolder}
          min={1}
          max={100}
          onChange={(minFilesForSubfolder) => patch("organization", { minFilesForSubfolder })}
        />
        <SelectRow
          label={t("settings.organization.dateGrouping")}
          value={o.dateGrouping}
          onChange={(dateGrouping) => patch("organization", { dateGrouping })}
          options={(["none", "year", "month"] as const).map((v) => ({ value: v, label: t(`dateGrouping.${v}`) }))}
        />
      </Card>
      <Card title={t("settings.organization.classification")}>
        <Row label={t("settings.organization.confidence")} hint={t("settings.organization.confidenceHint")}>
          <Slider
            value={o.confidenceThreshold}
            min={0}
            max={1}
            step={0.05}
            format={f.percent}
            label={t("settings.organization.confidence")}
            onChange={(confidenceThreshold) => patch("organization", { confidenceThreshold }, 350)}
          />
        </Row>
        <SelectRow
          label={t("settings.organization.unknown")}
          value={o.unknownBehavior}
          onChange={(unknownBehavior) => patch("organization", { unknownBehavior })}
          options={(["move", "leave"] as const).map((v) => ({
            value: v,
            label: t(`settings.organization.unknownOptions.${v}`),
          }))}
        />
        <SwitchRow
          label={t("settings.organization.content")}
          hint={t("settings.organization.contentHint")}
          checked={o.contentAnalysis}
          onChange={(contentAnalysis) => patch("organization", { contentAnalysis })}
        />
      </Card>
      <Card>
        <Row label={t("nav.categories")} hint={t("categories.intro")}>
          <Button onClick={() => void navigate("/categories")}>{t("common.open")}</Button>
        </Row>
        <Row label={t("nav.extensions")} hint={t("extensions.intro")}>
          <Button onClick={() => void navigate("/extensions")}>{t("common.open")}</Button>
        </Row>
      </Card>
    </>
  );
}
