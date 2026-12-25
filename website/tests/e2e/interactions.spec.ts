import { expect, test } from "./fixtures";

test("before and after: organize, undo, replay", async ({ page }) => {
  await page.goto("/en");
  const demo = page.getByTestId("chaos");
  await demo.scrollIntoViewIfNeeded();
  await demo.getByRole("button", { name: "Organize", exact: true }).click();
  await expect(demo).toHaveAttribute("data-state", "done", { timeout: 15_000 });
  await expect(demo.getByRole("status")).toContainText("Everything has a place");
  await demo.getByRole("button", { name: "Undo" }).click();
  await expect(demo).toHaveAttribute("data-state", "undone");
});

test("interactive demo: preview, organize, report, undo", async ({ page }) => {
  await page.goto("/en#demo");
  const demo = page.getByTestId("demo");
  await demo.getByRole("radio", { name: /Desktop/ }).check();
  await demo.getByRole("switch", { name: "Enable AI simulation" }).click();
  await demo.getByRole("button", { name: "Preview changes" }).click();
  await expect(demo).toHaveAttribute("data-phase", "preview");
  await expect(demo.getByText("Protected project")).toBeVisible();
  await demo.getByRole("button", { name: "Organize files" }).click();
  await expect(demo).toHaveAttribute("data-phase", "done", { timeout: 15_000 });
  await expect(demo.getByRole("status").first()).toContainText("6 files moved");
  await expect(page.getByTestId("demo-groups")).toBeVisible();
  await demo.getByRole("button", { name: "Undo" }).click();
  await expect(demo).toHaveAttribute("data-phase", "idle");
  await expect(demo.getByRole("status").first()).toContainText("Every file is back in Desktop");
  await demo.getByRole("button", { name: "Reset demo" }).click();
  await expect(demo.getByRole("status").first()).toContainText("10 files waiting in Downloads");
});

test("rule builder updates its matches", async ({ page }) => {
  await page.goto("/en#rules");
  const rules = page.getByTestId("rules");
  const matches = page.getByTestId("rule-matches").getByRole("listitem");
  await expect(matches).toHaveCount(2);
  await rules.getByLabel("Value").nth(1).fill("report");
  await expect(matches).toHaveCount(1);
  await expect(matches).toContainText("report_q2.pdf");
  await rules.getByLabel("Combine conditions with").selectOption("any");
  await expect(rules.getByRole("status")).toContainText("4 files match");
  await rules.getByRole("button", { name: "Remove second condition" }).click();
  await expect(matches).toHaveCount(3);
  await rules.getByLabel("Value").fill("");
  await expect(rules.getByRole("status")).toContainText("No files match");
});

test("history: undo a run and replay it", async ({ page }) => {
  await page.goto("/en");
  await page.locator("#history-title").scrollIntoViewIfNeeded();
  const history = page.getByTestId("history");
  await expect(history.getByRole("status")).toContainText("Completed");
  await history.getByRole("button", { name: "Undo this run" }).click();
  await expect(history.getByRole("status")).toContainText("Undone");
  await history.getByRole("button", { name: "Replay" }).click();
  await expect(history.getByRole("status")).toContainText("Completed");
});

test("FAQ opens and closes with the keyboard", async ({ page }) => {
  await page.goto("/en#faq");
  const item = page.locator("#faq details").filter({ hasText: "Does FlowDesk delete my files?" });
  await item.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(item).toHaveAttribute("open", "");
  await page.keyboard.press("Enter");
  await expect(item).not.toHaveAttribute("open", "");
});

test("privacy levels, storage and appearance preview respond", async ({ page }) => {
  await page.goto("/en");
  const privacy = page.getByTestId("privacy");
  await expect(privacy.getByText("Stays on your Mac")).toHaveCount(5);
  await privacy.getByText("Names and metadata").first().click();
  await expect(privacy.getByText("Stays on your Mac")).toHaveCount(3);
  await page.getByRole("button", { name: /^Images/ }).click();
  await expect(page.getByTestId("storage-detail").getByRole("heading", { level: 3 })).toHaveText("Images");
  const customize = page.getByTestId("customize");
  await customize.getByText("Light", { exact: true }).click();
  await expect(customize.locator("[data-preview-theme]")).toHaveAttribute("data-preview-theme", "light");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
