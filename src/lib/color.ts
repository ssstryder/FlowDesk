export const CHART_COLORS = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `var(--cat-${i})`);
export const chartColor = (i: number) => CHART_COLORS[i % CHART_COLORS.length]!;
export const ACCENTS = [
  "#8B5CF6",
  "#6366F1",
  "#3B82F6",
  "#0EA5E9",
  "#14B8A6",
  "#22C55E",
  "#F59E0B",
  "#F97316",
  "#EF4444",
  "#EC4899",
];
export const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);

/** Black or white, whichever reads better on the (slightly darkened) accent used for buttons. */
export function readableOn(hex: string): "#ffffff" | "#0b0d14" {
  if (!isHex(hex)) return "#ffffff";
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = (parseInt(hex.slice(i, i + 2), 16) / 255) * 0.86;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (lum + 0.05) >= 4.5 ? "#ffffff" : "#0b0d14";
}
