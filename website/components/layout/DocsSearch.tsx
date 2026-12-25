"use client";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";

export interface SearchEntry {
  href: string;
  page: string;
  title: string;
  text: string;
}
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Searches titles and text in the browser. The guides show again as soon as the field is empty. */
export function DocsSearch({ entries, children }: { entries: SearchEntry[]; children: ReactNode }) {
  const t = useTranslations("pages.docs");
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim());
  const index = useMemo(() => entries.map((e) => ({ e, title: fold(`${e.page} ${e.title}`), text: fold(e.text) })), [entries]);
  const words = fold(q).split(/\s+/).filter(Boolean);
  const hits = words.length
    ? index
        .filter((i) => words.every((w) => i.title.includes(w) || i.text.includes(w)))
        .sort((a, b) => Number(words.every((w) => b.title.includes(w))) - Number(words.every((w) => a.title.includes(w))))
        .slice(0, 8)
    : [];
  const snippet = (text: string) => {
    const at = Math.max(0, fold(text).indexOf(words[0] ?? "") - 50);
    return `${at ? "…" : ""}${text.slice(at, at + 150)}…`;
  };
  return (
    <div>
      <label className="relative block max-w-xl">
        <span className="sr-only">{t("search")}</span>
        <Search size={19} aria-hidden className="absolute top-1/2 left-4 -translate-y-1/2 text-ink3" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("search")} className="field h-14 w-full rounded-[15px] pl-12 placeholder:text-ink3" />
      </label>
      <div role="status" className="sr-only">
        {words.length > 0 && hits.length === 0 && t("none", { query: q })}
      </div>
      <div className="mt-10">
        {!words.length ? (
          children
        ) : hits.length ? (
          <ul className="max-w-3xl divide-y divide-line border-y border-line">
            {hits.map(({ e }) => (
              <li key={e.href}>
                <Link href={e.href} className="block py-5 hover:text-link">
                  <span className="block text-sm text-ink3">{e.page}</span>
                  <span className="font-medium">{e.title}</span>
                  <span className="mt-0.5 block text-[0.9375rem] text-ink2">{snippet(e.text)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p aria-hidden className="text-ink2">{t("none", { query: q })}</p>
        )}
      </div>
    </div>
  );
}
