import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { FlowField } from "@/components/animations/FlowField";
import { AmbientBackground } from "@/components/ui/AmbientBackground";
import { PrimaryAction } from "@/components/ui/PrimaryAction";

export async function FinalCta() {
  const t = await getTranslations("final");
  return (
    <section aria-labelledby="final-title" className="relative isolate overflow-clip border-t border-line py-28 text-center lg:py-40">
      <AmbientBackground variant="final" />
      <div className="relative mx-auto flex h-[260px] items-center justify-center lg:h-[320px]">
        <FlowField variant="final" className="absolute inset-0" />
        <Image src="/brand/logo.webp" alt="" width={196} height={196} sizes="196px" className="drift relative h-auto w-[148px] drop-shadow-[0_30px_60px_rgba(80,60,220,0.55)] lg:w-[196px]" />
      </div>
      <div className="wrap relative">
        <h2 id="final-title" className="mx-auto max-w-[14ch] text-[clamp(2.5rem,6.6vw,5.75rem)] leading-[0.98] font-semibold tracking-[-0.052em]">
          {t("title")}
        </h2>
        <p className="lede mx-auto mt-6 max-w-[44ch]">{t("sub")}</p>
        <PrimaryAction large className="mt-9" />
      </div>
    </section>
  );
}
