import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FlaskConical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { QueryView } from "@/components/feedback/states";
import { Button } from "@/components/ui/Button";
import { Card, Row } from "@/components/ui/Card";
import { Select, Switch } from "@/components/ui/Fields";
import { useAction } from "@/hooks/useAction";
import { api } from "@/services/api";
import type { DevFaults } from "@/types/ipc";

const AI_FAULTS: DevFaults["ai"][] = ["none", "timeout", "offline", "rateLimited", "invalidJson", "malicious"];
const SWITCHES = ["permissionDenied", "interruptBeforeMove", "interruptAfterMove"] as const;

/** Only rendered in developer mode, where the backend uses a separate database. */
export function DevTools() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["devFaults"], queryFn: api.devFaults });
  const save = useAction(api.devSetFaults, { onSuccess: (_, faults) => qc.setQueryData(["devFaults"], faults) });
  const sandbox = useAction(() => api.devCreateSandbox(), {
    success: (l) => t("diagnostics.dev.created", { name: l.name }),
  });
  return (
    <Card title={t("diagnostics.dev.title")} description={t("diagnostics.dev.hint")}>
      <Row label={t("diagnostics.dev.sandbox")} hint={t("diagnostics.dev.sandboxHint")}>
        <Button icon={FlaskConical} busy={sandbox.isPending} onClick={() => sandbox.mutate()}>
          {t("diagnostics.dev.create")}
        </Button>
      </Row>
      <QueryView query={query} compact>
        {(faults) => (
          <>
            <Row label={t("diagnostics.dev.ai")}>
              <Select
                value={faults.ai}
                label={t("diagnostics.dev.ai")}
                onChange={(ai) => save.mutate({ ...faults, ai })}
                options={AI_FAULTS.map((v) => ({ value: v, label: t(`diagnostics.dev.aiFaults.${v}`) }))}
              />
            </Row>
            {SWITCHES.map((k) => (
              <Row key={k} label={t(`diagnostics.dev.${k}`)}>
                <Switch
                  checked={faults[k]}
                  label={t(`diagnostics.dev.${k}`)}
                  onChange={(v) => save.mutate({ ...faults, [k]: v })}
                />
              </Row>
            ))}
          </>
        )}
      </QueryView>
    </Card>
  );
}
