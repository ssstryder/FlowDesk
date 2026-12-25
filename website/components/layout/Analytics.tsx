import Script from "next/script";
import { analytics } from "@/config/product";

/** Renders nothing until a provider, script address and site id are all configured. */
export function Analytics() {
  const { provider, src, siteId } = analytics;
  if (!provider || !src || !siteId) return null;
  return provider === "umami" ? (
    <Script src={src} data-website-id={siteId} strategy="lazyOnload" />
  ) : (
    <Script src={src} data-domain={siteId} strategy="lazyOnload" />
  );
}
