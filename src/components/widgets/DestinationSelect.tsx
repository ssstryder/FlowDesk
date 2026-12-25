import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Fields";
import { useDestinations } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { api } from "@/services/api";

/** Only folders the user authorised can be chosen; the button opens the native picker to authorise another. */
export function DestinationSelect({
  value,
  onChange,
  placeholder,
  icon,
}: {
  value: string;
  onChange: (id: string) => void;
  placeholder?: string;
  icon?: ReactNode;
}) {
  const { t } = useTranslation();
  const query = useDestinations();
  const pick = useAction(() => api.pickDestination(), {
    onSuccess: (d) => {
      if (!d) return;
      void query.refetch();
      onChange(d.id);
    },
  });
  const options = [
    { value: "", label: placeholder ?? t("destination.choose"), disabled: value !== "" },
    ...(query.data ?? []).map((d) => ({
      value: d.id,
      label: d.unconfirmed
        ? `${d.label} (${t("destination.unconfirmed")})`
        : d.exists
          ? d.label
          : `${d.label} (${t("destination.missing")})`,
    })),
  ];
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {icon}
      <Select
        value={value}
        options={options}
        onChange={(v) => v && onChange(v)}
        label={t("destination.folder")}
        className="w-52"
      />
      <Button busy={pick.isPending} onClick={() => pick.mutate()}>
        {t("destination.pick")}
      </Button>
    </span>
  );
}
