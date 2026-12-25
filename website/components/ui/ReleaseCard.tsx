import { getTranslations } from "next-intl/server";
import type { RELEASES } from "@/content/product-state";
import type { Locale } from "@/i18n/routing";

export async function ReleaseCard({ release, locale }: { release: (typeof RELEASES)[number]; locale: Locale }) {
  const t = await getTranslations("pages.changelog");
  return (
    <article className="grid gap-8 border-b border-line py-14 lg:grid-cols-[240px_1fr]">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h2 className="font-mono text-3xl font-medium tracking-[-0.04em]">{release.version}</h2>
        <p className="mt-1.5 text-ink2">{release.released ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(release.released)) : t("current")}</p>
      </div>
      <div className="space-y-10">
        {release.groups.map((g) => (
          <section key={g.kind}>
            <h3 className="h3">{t(g.kind)}</h3>
            <ul className="mt-3 max-w-[68ch] list-disc space-y-2 pl-5 text-ink2 marker:text-link">
              {g.items.map((i) => (
                <li key={i.en} className="pl-1">
                  {i[locale]}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </article>
  );
}
