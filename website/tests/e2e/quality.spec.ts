import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, LOCALES, PAGES, test } from "./fixtures";

/** Scrolls the whole page so lazy parts are mounted. */
const readThrough = (page: Page) =>
  page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
      scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 40));
    }
    scrollTo({ top: 0, behavior: "instant" });
  });

for (const width of [320, 375, 430, 768, 1024, 1440, 1920, 2560])
  test(`no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    // The landing page in both languages; the longer texts are in Portuguese.
    for (const url of ["/en", ...PAGES.map((p) => `/pt-PT${p}`)]) {
      await page.goto(url, { waitUntil: "domcontentloaded" });
      await readThrough(page);
      const out = await page.evaluate(() => {
        const limit = document.documentElement.clientWidth + 1;
        return [...document.querySelectorAll("main *, header *, footer *")]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            if (r.right <= limit || !r.width) return false;
            for (let a: Element | null = e; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== "visible") return false;
            return true;
          })
          .map((e) => `${e.tagName}.${e.getAttribute("class")}`)
          .slice(0, 3);
      });
      expect(out, url).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), url).toBe(0);
    }
  });

for (const theme of ["dark", "light"])
  for (const locale of LOCALES)
    test(`accessibility: ${theme}, ${locale}`, async ({ page, browserName }) => {
      test.skip(browserName !== "chromium", "axe checks the same rules in every engine");
      test.setTimeout(120_000);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.addInitScript((t) => localStorage.setItem("flowdesk-theme", t), theme);
      for (const p of PAGES) {
        await page.goto(`/${locale}${p}`);
        await readThrough(page);
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target} ${n.any[0]?.message ?? ""}`).join(" | ")}`), `/${locale}${p}`).toEqual([]);
      }
    });

test("layout doesn't shift while the page is read", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium reports layout shifts");
  await page.addInitScript(() => {
    const w = window as unknown as { cls: number };
    w.cls = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { const s = e as unknown as { value: number; hadRecentInput: boolean }; if (!s.hadRecentInput) w.cls += s.value; })).observe({ type: "layout-shift", buffered: true });
  });
  for (const url of ["/en", "/pt-PT"]) {
    await page.goto(url);
    await readThrough(page);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBeLessThan(0.05);
  }
});

test("metadata, structured data and security headers", async ({ page, request, browserName }) => {
  test.skip(browserName !== "chromium", "server output is the same in every engine");
  const titles = new Set<string>();
  for (const locale of LOCALES)
    for (const p of PAGES) {
      const res = await page.goto(`/${locale}${p}`, { waitUntil: "domcontentloaded" });
      const title = await page.title();
      expect(titles.has(`${locale}${title}`), title).toBe(false);
      titles.add(`${locale}${title}`);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{20,}/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/${locale}${p}$`));
      await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(3);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", new RegExp(`/og/${locale}\\.png$`));
      expect(res!.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
    }
  await page.goto("/en");
  for (const json of await page.locator('script[type="application/ld+json"]').allTextContents()) {
    expect(() => JSON.parse(json)).not.toThrow();
    expect(json).not.toMatch(/aggregateRating|review"/);
  }
  for (const url of ["/sitemap.xml", "/robots.txt", "/manifest.webmanifest", "/og/en.png", "/og/pt-PT.png", "/icon.png", "/apple-icon.png"]) expect((await request.get(url)).status(), url).toBe(200);
});
