import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { product } from "@/config/product";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemePicker } from "./ThemeSwitcher";

export async function Footer() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const columns = [
    {
      title: t("product"),
      links: [
        ["/features", nav("features")],
        ["/download", t("download")],
        ["/#how", nav("how")],
        ["/changelog", nav("changelog")],
        ["/roadmap", t("roadmap")],
      ],
    },
    {
      title: t("resources"),
      links: [
        ["/docs", t("docs")],
        ["/#faq", nav("faq")],
        ["/docs/getting-started", t("start")],
        ["/support", t("support")],
      ],
    },
    {
      title: t("legal"),
      links: [
        ["/privacy", t("privacy")],
        ["/terms", t("terms")],
        ["/licenses", t("licenses")],
      ],
    },
  ];
  return (
    <footer className="relative border-t border-line bg-bg2">
      <div className="wrap grid gap-12 py-16 md:grid-cols-[1.6fr_1fr_1fr_1fr] md:gap-8">
        <div>
          <Link href="/" className="inline-flex items-center gap-3" aria-label={nav("home")}>
            <Image src="/brand/logo.webp" alt="" width={44} height={44} sizes="44px" />
            <span className="text-xl font-semibold tracking-[-0.03em]">FlowDesk</span>
          </Link>
          <p className="mt-4 text-ink2">{t("tagline")}</p>
        </div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="small font-semibold">{c.title}</h2>
            <ul className="mt-2">
              {c.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href!} className="inline-flex min-h-10 items-center text-[0.9375rem] text-ink2 transition-colors hover:text-ink">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        {product.social.length > 0 && (
          <nav aria-label={t("social")}>
            <h2 className="small font-semibold">{t("social")}</h2>
            <ul className="mt-2">
              {product.social.map((s) => (
                <li key={s.href}>
                  <a href={s.href} rel="me noopener" className="inline-flex min-h-10 items-center text-[0.9375rem] text-ink2 hover:text-ink">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      <div className="wrap flex flex-col items-start justify-between gap-4 border-t border-line py-6 sm:flex-row sm:items-center">
        <p className="small text-ink3">{t("rights", { year: new Date().getFullYear() })}</p>
        <div className="flex flex-wrap items-center gap-3">
          <LanguageSwitcher />
          <ThemePicker name="theme-footer" />
        </div>
      </div>
    </footer>
  );
}
