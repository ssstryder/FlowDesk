import { useTranslations } from "next-intl";
import { FileSheet } from "@/components/product/FileIcon";
import { Folder } from "@/components/product/Folder";
import { AmbientBackground } from "@/components/ui/AmbientBackground";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("pages.notFound");
  const c = useTranslations("common");
  return (
    <section className="relative isolate grid min-h-[88svh] place-items-center overflow-clip pt-28 pb-20 text-center">
      <AmbientBackground variant="final" />
      <div className="wrap">
        {/* An ordered row of folders, and the one file that wandered off. */}
        <div aria-hidden className="relative mx-auto mb-14 flex h-44 max-w-xl items-end justify-center gap-5 sm:gap-9">
          <Folder size={84} />
          <span className="opacity-40">
            <Folder size={84} open />
          </span>
          <Folder size={84} />
          <span className="drift absolute top-0 right-[8%] rotate-[19deg] sm:right-[4%]">
            <FileSheet name="404.txt" size={62} />
          </span>
        </div>
        <h1 className="h2 mx-auto max-w-[15ch]">{t("title")}</h1>
        <p className="lede mx-auto mt-5 max-w-[44ch]">{t("text")}</p>
        <Link href="/" className="btn btn-primary btn-lg mt-8">
          {c("backHome")}
        </Link>
      </div>
    </section>
  );
}
