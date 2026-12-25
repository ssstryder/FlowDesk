"use client";
import clsx from "clsx";
import { ArrowDownToLine } from "lucide-react";
import { useTranslations } from "next-intl";
import { product } from "@/config/product";
import { Link } from "@/i18n/navigation";
import { track } from "@/lib/analytics";

/**
 * The main button. It always reflects what is really available: a download, an early access page,
 * or, while neither exists, the demo on this site.
 */
export function PrimaryAction({ large, className }: { large?: boolean; className?: string }) {
  const t = useTranslations("common");
  const style = clsx("btn btn-primary", large && "btn-lg", className);
  if (product.availability === "public")
    return (
      <a href={product.downloadUrl!} className={style} onClick={() => track("download_clicked")}>
        <ArrowDownToLine size={18} aria-hidden />
        {t("download")}
      </a>
    );
  if (product.availability === "early")
    return (
      <a href={product.earlyAccessUrl!} className={style} onClick={() => track("early_access_clicked")}>
        {t("earlyAccess")}
      </a>
    );
  return (
    <Link href="/#demo" className={style}>
      {t("tryDemo")}
    </Link>
  );
}
