import { Clock, CornerDownLeft, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/feedback/states";
import { useSearch } from "@/hooks/queries";
import { useDebounced } from "@/hooks/useDebounced";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { usePaletteActions, useHitEntry, type PaletteEntry } from "@/hooks/usePaletteActions";
import { useBoot } from "@/hooks/useSettings";
import { cn } from "@/lib/cn";
import { api } from "@/services/api";

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  useFocusTrap(panel);
  const { settings } = useBoot();
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);
  const query = useDebounced(text.trim(), 140);
  const hits = useSearch(query, 24);
  const history = useQuery({
    queryKey: ["searchHistory"],
    queryFn: api.searchHistory,
    enabled: settings.general.searchHistory,
    staleTime: 0,
  });
  const actions = usePaletteActions();
  const toEntry = useHitEntry();

  const needle = text.trim().toLowerCase();
  const matching = actions.filter((a) => !needle || a.title.toLowerCase().includes(needle)).slice(0, needle ? 8 : 9);
  const recent: PaletteEntry[] =
    needle === "" && settings.general.searchHistory
      ? (history.data ?? [])
          .slice(0, 5)
          .map((q) => ({ id: `h-${q}`, title: q, icon: Clock, run: () => setText(q), keepOpen: true }))
      : [];
  const groups = [
    { id: "recent", entries: recent },
    { id: "results", entries: needle ? (hits.data ?? []).map(toEntry) : [] },
    { id: "actions", entries: matching },
  ].filter((g) => g.entries.length > 0);
  const flat = groups.flatMap((g) => g.entries);
  const failed = needle !== "" && hits.data === undefined && hits.error;
  const active = Math.min(index, flat.length - 1);

  const choose = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    if (!entry.keepOpen) onClose();
    entry.run();
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") setIndex((active + 1) % Math.max(1, flat.length));
    else if (e.key === "ArrowUp") setIndex((active - 1 + flat.length) % Math.max(1, flat.length));
    else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) choose(flat[active]);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex justify-center bg-black/35 pt-[12vh]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={t("palette.title")}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="glass-pop animate-rise flex h-fit max-h-[62vh] w-[620px] max-w-[calc(100vw-4rem)] flex-col overflow-hidden rounded-xl border border-line-strong shadow-pop"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={17} className="text-text2" aria-hidden />
          <input
            data-autofocus
            role="combobox"
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-activedescendant={flat[active] ? `${id}-${active}` : undefined}
            aria-label={t("palette.title")}
            placeholder={t("palette.placeholder")}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setIndex(0);
            }}
            spellCheck={false}
            className="h-12 flex-1 bg-transparent text-lg outline-none"
          />
        </div>
        {failed && <ErrorState compact error={failed} onRetry={() => void hits.refetch()} />}
        <div id={`${id}-list`} role="listbox" aria-label={t("palette.title")} className="min-h-0 overflow-auto p-1.5">
          {flat.length === 0 && !failed && (
            <p className="px-3 py-8 text-center text-text2">
              {hits.isFetching ? t("common.loading") : t("palette.empty")}
            </p>
          )}
          {groups.map((g) => (
            <div key={g.id} role="group" aria-label={t(`palette.${g.id}`)}>
              <div className="px-2.5 pt-2 pb-1 text-xs font-semibold text-text3">{t(`palette.${g.id}`)}</div>
              {g.entries.map((entry) => {
                const i = flat.indexOf(entry);
                const on = i === active;
                return (
                  <div
                    key={entry.id}
                    id={`${id}-${i}`}
                    ref={on ? (el) => el?.scrollIntoView?.({ block: "nearest" }) : undefined}
                    role="option"
                    aria-selected={on}
                    onMouseMove={() => i !== index && setIndex(i)}
                    onClick={() => choose(entry)}
                    className={cn("flex h-9 items-center gap-3 rounded-sm px-2.5", on && "bg-active")}
                  >
                    <entry.icon size={15} className="shrink-0 text-text2" aria-hidden />
                    <span className="truncate">{entry.title}</span>
                    {entry.subtitle && (
                      <span className="min-w-0 flex-1 truncate text-sm text-text3">{entry.subtitle}</span>
                    )}
                    <span className="ml-auto text-sm text-text3">{entry.hint}</span>
                    {on && <CornerDownLeft size={13} className="text-text3" aria-hidden />}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
