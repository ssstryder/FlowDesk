import { CircleAlert, RotateCw, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { cn } from "@/lib/cn";
import { errorText } from "@/lib/errors";

interface EmptyProps {
  icon: LucideIcon;
  title: string;
  body?: string;
  action?: ReactNode;
  compact?: boolean;
}
export const EmptyState = ({ icon: Icon, title, body, action, compact }: EmptyProps) => (
  <div
    className={cn(
      "flex flex-col items-center justify-center text-center",
      compact ? "gap-1 py-4" : "gap-1.5 px-6 py-14",
    )}
  >
    <Icon size={compact ? 18 : 26} strokeWidth={1.5} className="mb-1 text-text3" aria-hidden />
    <p className={cn("font-medium", !compact && "text-md")}>{title}</p>
    {body && <p className="max-w-[52ch] text-text2">{body}</p>}
    {action && <div className="mt-3 flex gap-2">{action}</div>}
  </div>
);

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <CircleAlert size={24} strokeWidth={1.5} className="text-error-text" aria-hidden />
      <p className="font-medium">{t("common.loadFailed")}</p>
      <p className="selectable max-w-[60ch] text-text2">{errorText(t, error)}</p>
      {onRetry && (
        <Button icon={RotateCw} onClick={onRetry} className="mt-2">
          {t("common.retry")}
        </Button>
      )}
    </div>
  );
}

export function LoadingState({ compact }: { compact?: boolean }) {
  const { t } = useTranslation();
  return (
    <div role="status" className={cn("flex items-center justify-center gap-2 text-text2", compact ? "py-4" : "py-16")}>
      <Spinner />
      {t("common.loading")}
    </div>
  );
}

interface QueryLike<T> {
  data: T | undefined;
  error: unknown;
  refetch: () => unknown;
}
/** Loading, error and data handling for one query. Keeps showing data while a refetch fails. */
export function QueryView<T>({
  query,
  children,
  compact,
}: {
  query: QueryLike<T>;
  children: (data: T) => ReactNode;
  compact?: boolean;
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.error) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return <LoadingState compact={compact} />;
}
