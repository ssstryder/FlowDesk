import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { createFormatters } from "@/lib/format";

export function useFormat() {
  const { i18n } = useTranslation();
  return useMemo(() => createFormatters(i18n.language), [i18n.language]);
}
