import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "pt-PT"],
  defaultLocale: "en",
  localePrefix: "always",
  // Keeps a manual choice for a year instead of the default session cookie.
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
});
export type Locale = (typeof routing.locales)[number];
