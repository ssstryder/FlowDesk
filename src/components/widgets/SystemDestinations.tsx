import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { QueryView } from "@/components/feedback/states";
import { Button } from "@/components/ui/Button";
import { useDestinations } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { api } from "@/services/api";

const KINDS = ["documents", "pictures", "movies", "music"] as const;

/** Authorises the standard macOS folders as destinations. */
export function SystemDestinations() {
  const { t } = useTranslation();
  const query = useDestinations();
  const authorize = useAction(api.authorizeSystemDestination, { onSuccess: () => void query.refetch() });
  return (
    <QueryView compact query={query}>
      {(destinations) => (
        <ul className="grid grid-cols-2 gap-2">
          {KINDS.map((kind) => {
            const on = destinations.some((d) => d.kind === kind && !d.unconfirmed);
            const name = t(`destination.system.${kind}`);
            return (
              <li key={kind} className="flex h-9 items-center justify-between rounded-md border border-line px-3">
                {name}
                {on ? (
                  <span className="inline-flex items-center gap-1 text-sm text-success-text">
                    <Check size={13} aria-hidden />
                    {t("destination.authorized")}
                  </span>
                ) : (
                  <Button
                    size="sm"
                    busy={authorize.isPending && authorize.variables === kind}
                    aria-label={t("destination.authorizeNamed", { name })}
                    onClick={() => authorize.mutate(kind)}
                  >
                    {t("destination.authorize")}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </QueryView>
  );
}
