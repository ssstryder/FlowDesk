import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { TrafficLights } from "@/components/product/MacWindow";
import { FileSheet } from "@/components/product/FileIcon";
import { Folder } from "@/components/product/Folder";
import { SectionHeading } from "@/components/ui/SectionHeading";

export async function MacIntegration() {
  const t = await getTranslations("macos");
  const c = await getTranslations("cat");
  const locale = await getLocale();
  const keys = [
    ["⌘ K", t("keys.search")],
    ["⇧ ⌘ S", t("keys.simulate")],
    ["⇧ ⌘ O", t("keys.organize")],
  ];
  return (
    <section id="macos" aria-labelledby="macos-title" className="border-t border-line py-24 lg:py-36">
      <div className="wrap">
        <SectionHeading id="macos-title" title={t("title")} sub={t("sub")} center className="mb-14" />
      </div>
      <div className="mx-auto max-w-[1440px] px-3 sm:px-6">
        <figure>
          <div className="reveal relative isolate h-[600px] overflow-hidden rounded-[22px] border border-line2 bg-[#141036] shadow-lift sm:h-[640px]">
            <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_85%_10%,#5b47d8,transparent_70%),radial-gradient(60%_70%_at_10%_95%,#1d6fb8,transparent_70%),radial-gradient(50%_60%_at_50%_60%,#3a2190,transparent_70%)]" />
            <div aria-hidden className="flex h-8 items-center gap-5 bg-black/30 px-4 text-[0.8125rem] font-medium text-white/90 backdrop-blur-md">
              <span className="font-bold">Finder</span>
              <span className="ml-auto grid h-6 w-8 place-items-center rounded-md bg-white/25">
                <TrayGlyph />
              </span>
              <span className="tabular-nums">14:10</span>
            </div>
            <div aria-hidden className="absolute top-24 left-[6%] hidden w-[54%] max-w-[700px] overflow-hidden rounded-win border border-line2 bg-surface shadow-lift md:block">
              <div className="flex h-12 items-center gap-6 border-b border-line px-4">
                <TrafficLights />
                <span className="font-semibold">Downloads</span>
              </div>
              <div className="grid grid-cols-4 gap-x-4 gap-y-8 p-8 text-center text-sm">
                {(["documents", "images", "videos", "archives"] as const).map((k) => (
                  <div key={k} className="flex flex-col items-center gap-2.5">
                    <Folder size={74} />
                    {c(k)}
                  </div>
                ))}
                {["export.xyz", "notes.md"].map((f) => (
                  <div key={f} className="flex flex-col items-center gap-2.5">
                    <FileSheet name={f} size={50} />
                    {f}
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute top-11 right-3 w-[min(340px,calc(100%-24px))] overflow-hidden rounded-[14px] border border-line2 shadow-lift sm:right-10">
              {(["dark", "light"] as const).map((theme) => (
                <Image key={theme} src={`/screenshots/tray-${theme}-${locale}.webp`} alt={t("trayAlt")} width={680} height={960} sizes="340px" quality={85} className={`block h-auto w-full ${theme === "dark" ? "only-dark" : "only-light"}`} />
              ))}
            </div>
            <div aria-hidden className="absolute bottom-10 left-[6%] hidden gap-3 lg:flex">
              {keys.map(([k, label]) => (
                <span key={k} className="flex items-center gap-3 rounded-xl border border-white/20 bg-black/35 py-2 pr-4 pl-2 text-sm text-white backdrop-blur-md">
                  <kbd className="rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 font-sans">{k}</kbd>
                  {label}
                </span>
              ))}
            </div>
          </div>
          <figcaption className="small mt-4 text-center text-ink3">{t("caption")}</figcaption>
        </figure>
      </div>
      <div className="wrap mt-16">
        <dl className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {(["menubar", "finder", "notifications", "shortcuts", "theme", "quicklook", "login"] as const).map((k) => (
            <div key={k}>
              <dt className="h3">{t(`features.${k}.title`)}</dt>
              <dd className="mt-1 text-[0.9688rem] leading-normal text-ink2">{t(`features.${k}.text`)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-14 max-w-[70ch] border-t border-line pt-8 text-ink2">{t("arch")}</p>
      </div>
    </section>
  );
}

/** The app's own menu bar icon. */
const TrayGlyph = () => (
  <svg width="17" height="17" viewBox="0 0 44 44" fill="none">
    <g stroke="#fff" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
      <path d="M5 32V12c0-2.500 1.500-4 4-4h8.500c1.300 0 2.300.5 3.200 1.500l1.800 2H33c2.300 0 3.800 1 4.300 3" />
      <path d="M5 32.500 9.800 18.500c.8-2.300 2.200-3.500 4.700-3.500H36c3 0 4.500 2 3.700 4.700l-4.200 13c-.8 2.300-2.200 3.300-4.500 3.300H8c-2.300 0-3.600-1.500-3-3.500Z" />
    </g>
    <path fill="#fff" d="M15 32c1-6 3-9.500 9-9.500h9.500c-1 2.800-2.800 3.500-5.500 3.700-6 .3-9.500 1.800-13 5.800Z" />
  </svg>
);
