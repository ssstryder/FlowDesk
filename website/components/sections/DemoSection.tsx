import { getTranslations } from "next-intl/server";
import { LazyInteractiveDemo } from "@/components/demos/LazyDemos";
import { AmbientBackground } from "@/components/ui/AmbientBackground";
import { SectionHeading } from "@/components/ui/SectionHeading";

export async function DemoSection() {
  const t = await getTranslations("demo");
  return (
    <section id="demo" aria-labelledby="demo-title" className="relative isolate border-t border-line py-24 lg:py-36">
      <AmbientBackground variant="quiet" />
      <div className="wrap">
        <SectionHeading id="demo-title" title={t("title")} sub={t("sub")} center className="mb-14" />
        <LazyInteractiveDemo />
      </div>
    </section>
  );
}
