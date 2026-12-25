/**
 * Everything the site claims about the release lives here. Change it here, never in a component.
 * Links that aren't configured stay hidden: no invented URLs.
 */
const httpsUrl = (value: string | undefined) => (value && /^https:\/\/.+/.test(value) ? value : null);

const downloadUrl = httpsUrl(process.env.NEXT_PUBLIC_DOWNLOAD_URL);
const earlyAccessUrl = httpsUrl(process.env.NEXT_PUBLIC_EARLY_ACCESS_URL);

export type Availability = "public" | "early" | "soon";

export const product = {
  name: "FlowDesk",
  version: "0.1.0",
  minMacOS: "13",
  downloadUrl,
  earlyAccessUrl,
  availability: (downloadUrl ? "public" : earlyAccessUrl ? "early" : "soon") as Availability,
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || null,
  /** Only official profiles. Empty until they exist. */
  social: [] as { label: string; href: string }[],
  /** Stays off until there is a business model to describe. */
  showPricing: false,
} as const;

const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
/** A local address is accepted too, so the indexable version of the site can be tested. */
const siteUrl = httpsUrl(rawSiteUrl) ?? (/^http:\/\/localhost(:\d+)?\/?$/.test(rawSiteUrl ?? "") ? rawSiteUrl : null);

export const site = {
  url: (siteUrl ?? "http://localhost:3200").replace(/\/$/, ""),
  isConfigured: Boolean(siteUrl),
  defaultTheme: "dark" as "dark" | "light" | "system",
};

export const analytics = {
  /** "plausible" or "umami". Nothing loads unless both values are set. */
  provider: process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER || null,
  src: httpsUrl(process.env.NEXT_PUBLIC_ANALYTICS_SRC),
  siteId: process.env.NEXT_PUBLIC_ANALYTICS_SITE_ID || null,
};
