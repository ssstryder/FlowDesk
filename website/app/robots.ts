import type { MetadataRoute } from "next";
import { site } from "@/config/product";

/** Closed to search engines until the public address is configured. */
export default function robots(): MetadataRoute.Robots {
  return site.isConfigured ? { rules: { userAgent: "*", allow: "/" }, sitemap: `${site.url}/sitemap.xml` } : { rules: { userAgent: "*", disallow: "/" } };
}
