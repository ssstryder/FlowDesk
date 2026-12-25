import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { PrimaryAction } from "@/components/ui/PrimaryAction";
import { product } from "@/config/product";
import { Link } from "@/i18n/navigation";

export async function DownloadCard() {
  const t = await getTranslations("download");
  const text = { public: t("publicText"), early: t("earlyText"), soon: t("soonText") }[product.availability];
  return (
    <div className="relative isolate overflow-hidden rounded-[32px] border border-line2 bg-surface p-7 shadow-lift sm:p-12 lg:grid lg:grid-cols-[1fr_auto] lg:gap-16 lg:p-16">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_90%_at_100%_0%,var(--glow-1),transparent_70%),radial-gradient(50%_70%_at_80%_110%,var(--glow-2),transparent_70%)]" />
      <div>
        <div className="flex items-center gap-4">
          <Image src="/brand/logo.webp" alt="" width={72} height={72} sizes="72px" />
          <div>
            <p className="text-2xl font-semibold tracking-[-0.035em]">FlowDesk</p>
            {product.availability !== "public" && <p className="font-medium text-warn-text">{t("soonTitle")}</p>}
          </div>
        </div>
        <p className="mt-7 max-w-[52ch] text-ink2">{text}</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
          <PrimaryAction large />
          <Link href="/changelog" className="link font-medium">
            {t("notes")}
          </Link>
          <Link href="/roadmap" className="link font-medium">
            {t("roadmap")}
          </Link>
        </div>
      </div>
      <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-line pt-8 lg:mt-0 lg:w-56 lg:grid-cols-1 lg:content-center lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
        {(
          [
            ["version", product.version],
            ["platform", "macOS"],
            ["arch", t("archValue")],
            ["requires", t("requiresValue", { version: product.minMacOS })],
          ] as const
        ).map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-ink3">{t(k)}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
