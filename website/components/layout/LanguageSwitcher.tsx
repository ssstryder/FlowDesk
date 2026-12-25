"use client";
import clsx from "clsx";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { track } from "@/lib/analytics";

const SHORT = { en: "EN", "pt-PT": "PT" } as const;

/** Real links, so the other language can be opened, shared and indexed. The choice is saved in a cookie. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const t = useTranslations("common");
  const locale = useLocale();
  const pathname = usePathname();
  return (
    <div role="group" aria-label={t("language")} className={clsx("flex items-center", className)}>
      {routing.locales.map((l) => (
        <Link
          key={l}
          href={pathname}
          locale={l}
          lang={l}
          hrefLang={l}
          scroll={false}
          prefetch={false}
          aria-label={`${SHORT[l]}, ${t(`lang.${l}`)}`}
          aria-current={l === locale ? "true" : undefined}
          onClick={() => l !== locale && track("language_changed")}
          className={clsx(
            "grid h-11 min-w-10 place-items-center rounded-[10px] px-2 text-sm font-medium transition-colors",
            l === locale ? "text-ink" : "text-ink3 hover:text-ink",
          )}
        >
          <span className={clsx(l === locale && "border-b-2 border-primary")}>{SHORT[l]}</span>
        </Link>
      ))}
    </div>
  );
}
