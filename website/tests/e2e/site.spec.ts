import { expect, LOCALES, PAGES, test } from "./fixtures";

test("chooses the browser's language and remembers a change", async ({ browser }) => {
  const context = await browser.newContext({ locale: "pt-PT", viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page).toHaveURL(/\/pt-PT$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-PT");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Os teus ficheiros.");
  await page.goto("/pt-PT/docs/gemini");
  await page.getByRole("banner").getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/docs\/gemini$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await context.close();
});

test("theme: dark by default, switches and survives a reload", async ({ page }) => {
  await page.goto("/en");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.getByTestId("theme-button").click();
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.getByRole("contentinfo").getByText("System", { exact: true }).click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(html).toHaveAttribute("data-theme", "light");
});

test("navigation reaches sections and pages", async ({ page }) => {
  await page.goto("/en");
  const nav = page.getByRole("banner").getByRole("navigation", { name: "Main" });
  await nav.getByRole("link", { name: "Security" }).click();
  await expect(page.locator("#security-title")).toBeInViewport();
  await nav.getByRole("link", { name: "Changelog" }).click();
  await expect(page).toHaveURL(/\/en\/changelog$/);
  await expect(page.getByRole("heading", { level: 2, name: "0.1.0" })).toBeVisible();
  await nav.getByRole("link", { name: "FAQ" }).click();
  await expect(page).toHaveURL(/\/en#faq$/);
  await expect(page.locator("#faq")).toBeInViewport();
});

test("keyboard: skip link and showcase tabs", async ({ page, browserName }) => {
  await page.goto("/en");
  // Safari only tabs to links with Option held, unless the visitor changes a setting.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.getByRole("tab", { name: "Dashboard" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Organizer" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "History" })).toBeFocused();
});

test("mobile menu opens, navigates and closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en");
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.locator("#mobile-menu");
  await expect(menu.getByRole("link", { name: "FAQ" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  await page.getByRole("button", { name: "Open menu" }).click();
  await menu.getByRole("link", { name: "Changelog" }).click();
  await expect(page).toHaveURL(/changelog$/);
  await expect(menu).toBeHidden();
});

test("download is honest while no build exists", async ({ page }) => {
  await page.goto("/en/download");
  const main = page.getByRole("main");
  await expect(main.getByText("Coming soon")).toBeVisible();
  await expect(main.getByRole("link", { name: /Download for macOS/ })).toHaveCount(0);
  await main.getByRole("link", { name: "Try the demo" }).click();
  await expect(page).toHaveURL(/\/en#demo$/);
  await expect(page.locator("#demo")).toBeInViewport();
});

test("documentation search", async ({ page }) => {
  await page.goto("/pt-PT/docs");
  const main = page.getByRole("main");
  await main.getByRole("searchbox").fill("niveis privacidade");
  const hit = main.getByRole("link", { name: /Níveis de privacidade/ });
  await expect(hit).toBeVisible();
  await hit.click();
  await expect(page).toHaveURL(/docs\/gemini#niveis-de-privacidade$/);
  await page.goto("/pt-PT/docs");
  await main.getByRole("searchbox").fill("zzzz");
  await expect(main.getByRole("status")).toContainText("zzzz");
  await main.getByRole("searchbox").fill("");
  await expect(main.getByRole("link", { name: /Primeiros passos/ })).toBeVisible();
});

test("unknown addresses show the 404 page", async ({ page, allow }) => {
  allow.errors = /404/;
  for (const [url, home] of [["/en/nowhere", "Back to home"], ["/pt-PT/docs/nada", "Voltar ao início"]] as const) {
    const res = await page.goto(url);
    expect(res!.status()).toBe(404);
    await page.getByRole("main").getByRole("link", { name: home }).click();
    await expect(page).toHaveURL(new RegExp(`/${url.split("/")[1]}$`));
  }
});

test("respects reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  const demo = page.getByTestId("chaos");
  await demo.getByRole("button", { name: "Organize", exact: true }).click();
  await expect(demo).toHaveAttribute("data-state", "done", { timeout: 3_000 });
  await page.waitForTimeout(600);
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getComputedTiming().iterations === Infinity).length);
  expect(running).toBe(0);
});

test("works without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Questions, answered plainly." })).toBeVisible();
  await context.close();
});

for (const locale of LOCALES)
  test(`every internal link and anchor works (${locale})`, async ({ page, request }) => {
    const links = new Set<string>();
    for (const p of PAGES) {
      await page.goto(`/${locale}${p}`, { waitUntil: "domcontentloaded" });
      for (const href of await page.locator("a[href]").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))) links.add(href);
      expect(await page.locator('a[href="#"], a:not([href])').count()).toBe(0);
    }
    const bodies = new Map<string, string>();
    for (const href of links) {
      const url = new URL(href);
      expect(url.hostname, "no external links are configured").toBe("localhost");
      if (!bodies.has(url.pathname)) {
        const res = await request.get(url.pathname);
        expect(res.status(), href).toBe(200);
        bodies.set(url.pathname, await res.text());
      }
      if (url.hash) expect(bodies.get(url.pathname)!.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), href).toBe(true);
    }
  });
