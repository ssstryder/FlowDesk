import { Search } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Page, Toolbar } from "@/components/layout/Page";
import { NumberInput, Select } from "@/components/ui/Fields";
import { Segmented } from "@/components/ui/Segmented";
import { activeFilter, FileFilters, NO_FILTER, SearchInput } from "@/components/widgets/FileFilters";
import { FileTable } from "@/components/widgets/FileTable";
import { useSearch } from "@/hooks/queries";
import { useDebounced } from "@/hooks/useDebounced";
import { useHitEntry } from "@/hooks/usePaletteActions";

export default function SearchPage() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<"files" | "everything">("files");
  const [filter, setFilter] = useState(NO_FILTER);
  const [minMb, setMinMb] = useState(0);
  const [age, setAge] = useState("");
  const debounced = useDebounced(query.trim());
  return (
    <Page fill title={t("nav.search")} description={t("search.intro")}>
      <Toolbar>
        <SearchInput value={query} onChange={setQuery} label={t("search.placeholder")} className="w-80" />
        <Segmented
          label={t("search.scope")}
          value={scope}
          onChange={setScope}
          options={[
            { value: "files", label: t("search.scopes.files") },
            { value: "everything", label: t("search.scopes.everything") },
          ]}
        />
      </Toolbar>
      {scope === "files" ? (
        <>
          <Toolbar>
            <FileFilters search={false} value={filter} onChange={setFilter} />
            <Select
              value={age}
              onChange={setAge}
              label={t("search.modified")}
              options={[
                { value: "", label: t("search.anyDate") },
                ...["1", "7", "30", "365"].map((d) => ({ value: d, label: t(`search.within.${d}`) })),
              ]}
            />
            <span className="inline-flex items-center gap-2 text-text2">
              {t("search.minSize")}
              <NumberInput
                value={minMb}
                min={0}
                max={1_000_000}
                label={t("search.minSize")}
                unit="MB"
                onChange={setMinMb}
              />
            </span>
          </Toolbar>
          <FileTable
            label={t("nav.search")}
            sort={{ id: "modified", desc: true }}
            filter={{
              ...activeFilter({ ...filter, query: debounced }),
              ...(age && { newerThanDays: Number(age), dateField: "modified" as const }),
              ...(minMb > 0 && { minSize: minMb * 1_000_000 }),
            }}
          />
        </>
      ) : (
        <Everything query={debounced} />
      )}
    </Page>
  );
}

function Everything({ query }: { query: string }) {
  const { t } = useTranslation();
  const hits = useSearch(query, 100);
  const toEntry = useHitEntry();
  if (!query) return <EmptyState icon={Search} title={t("search.start")} body={t("search.startBody")} />;
  return (
    <QueryView query={hits}>
      {(list) =>
        list.length === 0 ? (
          <EmptyState icon={Search} title={t("palette.empty")} body={t("search.noneBody")} />
        ) : (
          <ul className="card min-h-0 divide-y divide-line overflow-auto">
            {list.map(toEntry).map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={e.run}
                  className="flex h-9 w-full items-center gap-3 px-3 text-left -outline-offset-2 hover:bg-hover"
                >
                  <e.icon size={15} className="shrink-0 text-text2" aria-hidden />
                  <span className="truncate">{e.title}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-text3">{e.subtitle}</span>
                  <span className="text-sm text-text2">{e.hint}</span>
                </button>
              </li>
            ))}
          </ul>
        )
      }
    </QueryView>
  );
}
