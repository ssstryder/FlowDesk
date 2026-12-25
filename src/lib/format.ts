const UNITS = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte", "petabyte"] as const;

export interface Formatters {
  num: (n: number) => string;
  bytes: (n: number) => string;
  percent: (ratio: number) => string;
  date: (iso: string | null | undefined) => string;
  dateTime: (iso: string | null | undefined) => string;
  /** For narrow columns, such as "12/25/26, 3:04 PM". */
  dateTimeShort: (iso: string | null | undefined) => string;
  time: (iso: string | null | undefined) => string;
  relative: (iso: string | null | undefined) => string;
  duration: (ms: number) => string;
  weekday: (day: number) => string;
  day: (isoDay: string) => string;
  month: (isoDay: string) => string;
}

const NONE = "–";
const parse = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);

export function createFormatters(locale: string): Formatters {
  const dateFmt = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" });
  const dateTimeFmt = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const shortFmt = new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" });
  const timeFmt = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
  const dayFmt = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });
  const monthFmt = new Intl.DateTimeFormat(locale, { month: "short", year: "2-digit" });
  const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const relFmt = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  const numFmt = new Intl.NumberFormat(locale);
  const pctFmt = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const safe = (iso: string | null | undefined, fmt: Intl.DateTimeFormat) => {
    if (!iso) return NONE;
    const d = parse(iso);
    return Number.isNaN(d.getTime()) ? NONE : fmt.format(d);
  };

  return {
    num: (n) => numFmt.format(n),
    percent: (r) => (r > 0 && r < 0.005 ? `<${pctFmt.format(0.01)}` : pctFmt.format(r)),
    // macOS shows decimal units, so 1 KB = 1000 bytes.
    bytes: (n) => {
      const i = n > 0 ? Math.min(UNITS.length - 1, Math.floor(Math.log10(n) / 3)) : 0;
      const value = n / 1000 ** i;
      return new Intl.NumberFormat(locale, {
        style: "unit",
        unit: UNITS[i],
        unitDisplay: i === 0 ? "long" : "short",
        maximumFractionDigits: i === 0 || value >= 100 ? 0 : 1,
      }).format(value);
    },
    date: (iso) => safe(iso, dateFmt),
    dateTime: (iso) => safe(iso, dateTimeFmt),
    dateTimeShort: (iso) => safe(iso, shortFmt),
    time: (iso) => safe(iso, timeFmt),
    relative: (iso) => {
      if (!iso) return NONE;
      const secs = (parse(iso).getTime() - Date.now()) / 1000;
      const abs = Math.abs(secs);
      if (Number.isNaN(secs)) return NONE;
      if (abs < 60) return relFmt.format(0, "minute");
      if (abs < 3600) return relFmt.format(Math.round(secs / 60), "minute");
      if (abs < 86400) return relFmt.format(Math.round(secs / 3600), "hour");
      if (abs < 86400 * 30) return relFmt.format(Math.round(secs / 86400), "day");
      return safe(iso, dateFmt);
    },
    duration: (ms) => {
      const unit = (v: number, u: "second" | "minute" | "hour" | "millisecond") =>
        new Intl.NumberFormat(locale, { style: "unit", unit: u, unitDisplay: "narrow" }).format(v);
      if (ms < 1000) return unit(Math.round(ms), "millisecond");
      const s = Math.round(ms / 1000);
      if (s < 60) return unit(s, "second");
      if (s < 3600) return `${unit(Math.floor(s / 60), "minute")} ${unit(s % 60, "second")}`;
      return `${unit(Math.floor(s / 3600), "hour")} ${unit(Math.floor((s % 3600) / 60), "minute")}`;
    },
    weekday: (day) => weekdayFmt.format(new Date(2023, 0, 1 + day)),
    day: (iso) => safe(iso, dayFmt),
    month: (iso) => safe(iso, monthFmt),
  };
}
