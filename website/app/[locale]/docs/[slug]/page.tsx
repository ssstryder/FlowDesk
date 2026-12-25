import type { Metadata } from "next";
import clsx from "clsx";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { DocOpened } from "@/components/layout/DocOpened";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { DOCS, readArticle, type DocSlug } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";

type Props = { params: Promise<{ locale: Locale; slug: string }> };
const isDoc = (s: string): s is DocSlug => (DOCS as readonly string[]).includes(s);

export const generateStaticParams = () => DOCS.map((slug) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isDoc(slug)) return {};
  const [a, t] = [await readArticle("docs", locale, slug), await getTranslations({ locale, namespace: "meta" })];
  return pageMetadata({ locale, path: `/docs/${slug}`, title: a.title, description: a.summary, ogAlt: t("ogAlt") });
}

export default async function DocPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!isDoc(slug)) notFound();
  const t = await getTranslations("pages.docs");
  const all = await Promise.all(DOCS.map(async (s) => ({ slug: s, ...(await readArticle("docs", locale, s)) })));
  const at = DOCS.indexOf(slug);
  const a = all[at]!;
  const previous = all[at - 1];
  const next = all[at + 1];
  return (
    <div className="wrap grid gap-10 pt-32 pb-24 lg:grid-cols-[210px_minmax(0,1fr)_190px] lg:gap-14 lg:pt-40">
      <DocOpened />
      <nav aria-label={t("nav")} className="lg:sticky lg:top-28 lg:self-start">
        <Link href="/docs" className="font-semibold">
          {t("title")}
        </Link>
        <ul className="mt-3 flex flex-wrap gap-x-5 lg:block">
          {all.map((d) => (
            <li key={d.slug}>
              <Link href={`/docs/${d.slug}`} aria-current={d.slug === slug ? "page" : undefined} className={clsx("inline-flex min-h-10 items-center text-[0.9375rem]", d.slug === slug ? "font-medium text-link" : "text-ink2 hover:text-ink")}>
                {d.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <article className="min-w-0">
        <h1 className="text-[clamp(2.25rem,4.4vw,3.5rem)] leading-[1.02] font-semibold tracking-[-0.05em]">{a.title}</h1>
        <p className="lede mt-4 max-w-[56ch]">{a.summary}</p>
        {/* Trusted content: Markdown files from this repository, rendered at build time. */}
        <div className="prose" dangerouslySetInnerHTML={{ __html: a.html }} />
        <nav aria-label={t("pager")} className="mt-16 flex justify-between gap-6 border-t border-line pt-6">
          {previous ? (
            <Link href={`/docs/${previous.slug}`} className="group">
              <span className="block text-sm text-ink3">{t("previous")}</span>
              <span className="font-medium group-hover:text-link">{previous.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/docs/${next.slug}`} className="group text-right">
              <span className="block text-sm text-ink3">{t("next")}</span>
              <span className="font-medium group-hover:text-link">{next.title}</span>
            </Link>
          )}
        </nav>
      </article>
      <nav aria-label={t("onPage")} className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
        <p className="text-sm text-ink3">{t("onPage")}</p>
        <ul className="mt-2">
          {a.sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="block py-1.5 text-sm leading-snug text-ink2 hover:text-ink">
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
