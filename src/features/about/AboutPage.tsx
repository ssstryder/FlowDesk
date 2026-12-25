import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import logo from "@/assets/logo.png";
import { Page } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useBoot } from "@/hooks/useSettings";

export default function AboutPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const boot = useBoot();
  return (
    <Page title={t("nav.about")} width="normal">
      <Card>
        <div className="flex items-center gap-5 py-3">
          <img src={logo} alt="" width={72} height={72} />
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-semibold tracking-tight">FlowDesk</h2>
            <p className="text-text2">{t("app.tagline")}</p>
            <p className="selectable mt-1 text-sm text-text3">
              {t("about.version", { version: boot.version })} · {boot.os} · {boot.arch}
              {boot.devMode && ` · ${t("settings.advanced.dev")}`}
            </p>
          </div>
        </div>
      </Card>
      <Card title={t("about.how")}>
        <ul className="list-disc space-y-1 pl-4 text-text2">
          {(["move", "undo", "local"] as const).map((k) => (
            <li key={k}>{t(`about.points.${k}`)}</li>
          ))}
        </ul>
        <div className="mt-4 flex gap-2">
          <Button onClick={() => void navigate("/privacy")}>{t("nav.privacy")}</Button>
          <Button onClick={() => void navigate("/diagnostics")}>{t("nav.diagnostics")}</Button>
        </div>
      </Card>
    </Page>
  );
}
