import { Check, LifeBuoy, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PathText } from "@/components/ui/PathText";
import { useRecovery } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useFileActions } from "@/hooks/useFileActions";
import { useFormat } from "@/hooks/useFormat";
import { errorText } from "@/lib/errors";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import type { RecoveryItem } from "@/types/ipc";

export default function RecoveryPage() {
  const { t } = useTranslation();
  const query = useRecovery();
  return (
    <Page title={t("nav.recovery")} width="normal" description={t("recovery.intro")}>
      <QueryView query={query}>
        {(items) =>
          items.length === 0 ? (
            <Card>
              <EmptyState icon={LifeBuoy} title={t("recovery.empty")} body={t("recovery.emptyBody")} />
            </Card>
          ) : (
            <>
              <Notice>{t("recovery.safe")}</Notice>
              {items.map((i) => (
                <RecoveryCard key={i.operation.id} item={i} />
              ))}
            </>
          )
        }
      </QueryView>
    </Page>
  );
}

function RecoveryCard({ item }: { item: RecoveryItem }) {
  const { t } = useTranslation();
  const f = useFormat();
  const files = useFileActions();
  const o = item.operation;
  const resolve = useAction((action: RecoveryItem["actions"][number]) => api.resolveRecovery(o.id, action), {
    success: t("recovery.resolved"),
  });
  const run = async (action: RecoveryItem["actions"][number]) => {
    if (
      await confirm({
        title: t(`recovery.actions.${action}.title`),
        body: t(`recovery.actions.${action}.body`),
        confirmLabel: t(`recovery.actions.${action}.title`),
      })
    )
      resolve.mutate(action);
  };
  const places = [
    ["source", item.sourceExists, o.sourcePath],
    ["dest", item.destExists, o.destPath],
  ] as const;
  return (
    <Card title={o.originalName} description={`${f.dateTime(o.createdAt)} · ${f.bytes(o.size)}`}>
      {o.error && <p className="mb-2 text-text2">{errorText(t, o.error)}</p>}
      <ul className="space-y-1.5">
        {places.map(([id, exists, path]) => (
          <li key={id} className="flex items-center gap-2">
            {exists ? (
              <Check size={14} className="shrink-0 text-success-text" aria-hidden />
            ) : (
              <X size={14} className="shrink-0 text-text3" aria-hidden />
            )}
            <span className="w-52 shrink-0">{t(`recovery.${id}.${exists ? "present" : "missing"}`)}</span>
            <PathText path={path} className="flex-1" />
            {exists && (
              <Button size="sm" variant="ghost" onClick={() => files.reveal(path)}>
                {t("common.reveal")}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {item.tempExists && <p className="mt-2 text-text2">{t("recovery.temp")}</p>}
      {item.identical !== null && (
        <p className="mt-2 text-text2">{t(item.identical ? "recovery.identical" : "recovery.different")}</p>
      )}
      <div className="mt-3 space-y-2 border-t border-line pt-3">
        {item.actions.map((a, i) => (
          <div key={a} className="flex items-center gap-4">
            <p className="flex-1 text-sm text-text2">{t(`recovery.actions.${a}.body`)}</p>
            <Button
              variant={i === 0 ? "primary" : "secondary"}
              busy={resolve.isPending && resolve.variables === a}
              disabled={resolve.isPending}
              onClick={() => void run(a)}
            >
              {t(`recovery.actions.${a}.title`)}
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
}
