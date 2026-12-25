import { CopyCheck, ScanSearch } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { Page } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { useAction } from "@/hooks/useAction";
import { api } from "@/services/api";
import { isActive, useTasks } from "@/stores/tasks";
import { ExactView } from "./ExactView";
import { SimilarView } from "./SimilarView";

export default function DuplicatesPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const similar = params.get("tab") === "similar";
  const kind = similar ? "similar" : "duplicates";
  const running = useTasks((s) => Object.values(s.tasks).some((x) => x.kind === kind && isActive(x)));
  const find = useAction(() => (similar ? api.findSimilar() : api.findDuplicates()));
  const button = (
    <Button
      variant="primary"
      icon={similar ? ScanSearch : CopyCheck}
      busy={find.isPending || running}
      onClick={() => find.mutate()}
    >
      {t(running ? `${kind}.running` : `${kind}.run`)}
    </Button>
  );
  return (
    <Page title={t("nav.duplicates")} description={t(`${kind}.intro`)} actions={button}>
      <Segmented
        className="self-start"
        label={t("duplicates.view")}
        value={similar ? "similar" : "exact"}
        onChange={(v) => setParams(v === "similar" ? { tab: v } : {})}
        options={[
          { value: "exact", label: t("duplicates.exact") },
          { value: "similar", label: t("duplicates.similarTab") },
        ]}
      />
      {similar ? <SimilarView action={button} /> : <ExactView action={button} />}
    </Page>
  );
}
