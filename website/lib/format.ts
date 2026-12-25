export function formatSize(kb: number, locale: string) {
  const [value, unit] = kb >= 1e6 ? [kb / 1e6, "GB"] : kb >= 1e3 ? [kb / 1e3, "MB"] : [kb, "KB"];
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: value < 10 ? 1 : 0 }).format(value)} ${unit}`;
}
export const formatGb = (gb: number, locale: string) =>
  `${new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(gb)} GB`;
