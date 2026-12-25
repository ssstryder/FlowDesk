import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { TextInput } from "@/components/ui/Fields";
import { CategorySelect } from "./CategorySelect";
import { LocationSelect } from "./LocationSelect";

export interface CommonFilter {
  locationId: string;
  categoryId: string;
  extension: string;
  query: string;
}
export const NO_FILTER: CommonFilter = { locationId: "", categoryId: "", extension: "", query: "" };
/** Drops empty values, which the backend treats as "no filter". */
export const activeFilter = (f: CommonFilter): Partial<CommonFilter> => {
  const clean = { ...f, extension: f.extension.trim().replace(/^\./, "").toLowerCase(), query: f.query.trim() };
  return Object.fromEntries(Object.entries(clean).filter(([, v]) => v !== ""));
};

export const SearchInput = ({
  value,
  onChange,
  label,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  className?: string;
}) => (
  <span className={`relative ${className ?? "w-52"}`}>
    <Search
      size={13}
      className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-text3"
      aria-hidden
    />
    <TextInput
      type="search"
      value={value}
      onChange={onChange}
      aria-label={label}
      placeholder={label}
      className="w-full pl-7"
    />
  </span>
);

export function FileFilters({
  value,
  onChange,
  search = true,
}: {
  value: CommonFilter;
  onChange: (v: CommonFilter) => void;
  search?: boolean;
}) {
  const { t } = useTranslation();
  const set = (patch: Partial<CommonFilter>) => onChange({ ...value, ...patch });
  return (
    <>
      {search && <SearchInput value={value.query} onChange={(query) => set({ query })} label={t("files.filterName")} />}
      <LocationSelect
        value={value.locationId}
        onChange={(locationId) => set({ locationId })}
        label={t("common.location")}
        empty={t("files.allLocations")}
      />
      <CategorySelect
        value={value.categoryId}
        onChange={(categoryId) => set({ categoryId })}
        label={t("common.category")}
        empty={t("files.allCategories")}
      />
      <TextInput
        value={value.extension}
        onChange={(extension) => set({ extension })}
        aria-label={t("files.extension")}
        placeholder={t("files.extension")}
        className="w-24"
      />
    </>
  );
}
