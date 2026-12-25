/**
 * Captures the real FlowDesk interface with the app's own fictional demo data.
 * Needs the app's dev server: run `npm run dev` in the repository root first.
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const BASE = process.env.APP_URL ?? "http://localhost:1420/tests/browser.html";
const OUT = fileURLToPath(new URL("../public/screenshots/", import.meta.url));
const VIEWS = {
  dashboard: "/",
  organizer: "/organize",
  storage: "/storage",
  duplicates: "/duplicates",
  automation: "/monitoring",
  history: "/history",
};
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();

async function shoot(lang, theme) {
  const context = await browser.newContext({ viewport: { width: 1240, height: 800 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  // Marketing state: same fictional data, without the pending-recovery warnings the app's own tests need.
  await context.route("**/tests/mock/state.ts*", async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      "export function demoState(",
      `export function demoState(){const s=baseDemoState();s.recovery=[];s.notifications=s.notifications.filter(n=>n.id!=="n2");for(const l of s.locations)l.status="ok";return s}\nfunction baseDemoState(`,
    );
    await route.fulfill({ response, body });
  });
  await Promise.all(
    [...Object.entries(VIEWS), ["tray", "/tray"]].map(async ([name, route]) => {
      const page = await context.newPage();
      if (name === "tray") await page.setViewportSize({ width: 340, height: 480 });
      await page.goto(`${BASE}?theme=${theme}&lang=${lang}#${route}`);
      await page.locator("#root main, #root header").first().waitFor();
      if (name === "organizer") {
        const simulate = page.getByRole("button", { name: /^(simular|simulate|preview|pré-visualizar)/i }).first();
        if (await simulate.count()) await simulate.click().catch(() => {});
      }
      // The window is translucent on macOS; the browser needs a solid backdrop.
      await page.addStyleTag({ content: `html{background:${theme === "dark" ? "#0b0d14" : "#eef0f6"}!important}` });
      await page.waitForTimeout(1500);
      const png = await page.screenshot();
      await sharp(png).webp({ quality: 88 }).toFile(`${OUT}${name}-${theme}-${lang}.webp`);
      await page.close();
    }),
  );
  await context.close();
}
await Promise.all(["en", "pt-PT"].flatMap((l) => ["dark", "light"].map((t) => shoot(l, t))));
await browser.close();
