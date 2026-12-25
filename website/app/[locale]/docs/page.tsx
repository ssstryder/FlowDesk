import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { DocsSearch } from "@/components/layout/DocsSearch";
import { PageHeader } from "@/components/layout/PageHeader";
import { Link } from "@/i18n/navigation";
import { DOCS, readArticle } from "@/lib/content";
import { metadataFor, readLocale, type LocaleParams } from "@/lib/page";

export const generateMetadata = metadataFor("docs");

export default async function DocsPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  const t = await getTranslations("pages.docs");
  const { common, nav, pages } = await getMessages();
  const articles = await Promise.all(DOCS.map(async (slug) => ({ slug, ...(await readArticle("docs", locale, slug)) })));
  return (
    <NextIntlClientProvider messages={{ common, nav, pages: { docs: pages.docs } }}>
      <PageHeader title={t("title")} intro={t("intro")} />
      <div className="wrap py-14 lg:py-20">
        <DocsSearch entries={articles.flatMap((a) => a.sections.map((s) => ({ href: `/docs/${a.slug}#${s.id}`, page: a.title, title: s.title, text: s.text })))}>
          <ul className="max-w-3xl divide-y divide-line border-y border-line">
            {articles.map((a) => (
              <li key={a.slug}>
                <Link href={`/docs/${a.slug}`} className="group block py-6">
                  <h2 className="text-2xl font-semibold tracking-[-0.035em] transition-colors group-hover:text-link">{a.title}</h2>
                  <p className="mt-1 text-ink2">{a.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
        </DocsSearch>
      </div>
    </NextIntlClientProvider>
  );
}
