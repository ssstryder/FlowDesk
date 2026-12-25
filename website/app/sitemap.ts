import type { MetadataRoute } from "next";
import { site } from "@/config/product";
import { routing } from "@/i18n/routing";
import { DOCS } from "@/lib/content";

const PATHS = ["", "/features", "/download", "/changelog", "/roadmap", "/docs", ...DOCS.map((d) => `/docs/${d}`), "/support", "/privacy", "/terms", "/licenses"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.flatMap((path) =>
    routing.locales.map((locale) => ({
      url: `${site.url}/${locale}${path}`,
      changeFrequency: path === "" || path === "/changelog" ? ("weekly" as const) : ("monthly" as const),
      priority: path === "" ? 1 : 0.6,
      alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, `${site.url}/${l}${path}`])) },
    })),
  );
}
