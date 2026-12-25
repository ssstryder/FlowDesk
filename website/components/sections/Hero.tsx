import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { FlowField } from "@/components/animations/FlowField";
import { AppShot } from "@/components/product/AppShot";
import { AmbientBackground } from "@/components/ui/AmbientBackground";
import { GradientText } from "@/components/ui/GradientText";
import { PrimaryAction } from "@/components/ui/PrimaryAction";
import { Link } from "@/i18n/navigation";

export async function Hero() {
  const t = await getTranslations("hero");
  const locale = await getLocale();
  return (
    <section className="relative isolate overflow-clip pt-28 sm:pt-32 lg:pt-[clamp(6.5rem,15vh,9.5rem)]">
      <AmbientBackground variant="hero" />
      <div className="wrap relative z-10">
        <p className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-line2 bg-glass py-1.5 pr-4 pl-2 text-sm font-medium text-ink2">
          <Image src="/brand/logo.webp" alt="" width={22} height={22} sizes="22px" loading="eager" />
          {t("badge")}
        </p>
        <h1 className="display">
          <span className="block">{t("line1")}</span>
          <GradientText>{t("line2")}</GradientText>
        </h1>
      </div>
      <div className="relative mt-8 lg:mt-10 lg:min-h-[clamp(480px,60vh,680px)] lg:pb-24">
        {/* The strands start tangled under the text and arrive in order at the window. */}
        <FlowField variant="hero" riders className="absolute inset-x-0 bottom-0 h-[54%] [mask-image:linear-gradient(to_bottom,transparent,#000_18%)] lg:-top-[4%] lg:h-auto lg:[mask-image:none]" />
        <div className="wrap relative z-10 lg:grid lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="lede max-w-[46ch] lg:max-w-[36ch]">{t("sub")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <PrimaryAction large />
              <Link href="/#how" className="btn btn-glass btn-lg backdrop-blur-md">
                {t("secondary")}
              </Link>
            </div>
            <p className="small mt-5 text-ink3">{t("micro")}</p>
          </div>
        </div>
        <div className="relative z-10 mt-14 pb-16 pl-[max(1.25rem,4vw)] lg:absolute lg:top-0 lg:left-[44%] lg:mt-0 lg:w-[max(860px,64vw)] lg:pb-0 lg:pl-0">
          <div className="hero-window w-[max(640px,112vw)] lg:w-full">
            <AppShot name="dashboard" locale={locale} alt={t("shotAlt")} hero sizes="(min-width: 1344px) 64vw, (min-width: 1024px) 860px, (min-width: 571px) 112vw, 640px" />
          </div>
        </div>
      </div>
    </section>
  );
}
