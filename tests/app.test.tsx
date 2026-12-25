import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NAV_ITEMS } from "@/lib/nav";
import i18n from "@/i18n/config";
import { fail } from "./mock/backend";
import { demoState, emptyState, task } from "./mock/state";
import { renderApp } from "./render";
import { media } from "./setup";

const html = document.documentElement;

describe("navigation", () => {
  it("opens every page of the sidebar without errors or untranslated text", async () => {
    const missing = new Set<string>();
    i18n.options.saveMissing = true;
    i18n.on("missingKey", (_languages, _namespace, key: string) => missing.add(key));
    const { user } = renderApp("/", demoState());
    const nav = await screen.findByRole("navigation", { name: i18n.t("nav.label") });
    for (const item of NAV_ITEMS) {
      const name = i18n.t(`nav.${item.id}`);
      await user.click(within(nav).getByRole("link", { name: new RegExp(`^${name}`) }));
      await waitFor(() =>
        expect(within(nav).getByRole("link", { name: new RegExp(`^${name}`) })).toHaveAttribute("aria-current", "page"),
      );
      expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
      expect(screen.queryByText(i18n.t("errors.unknown"))).not.toBeInTheDocument();
    }
    i18n.options.saveMissing = false;
    i18n.off("missingKey");
    expect([...missing]).toEqual([]);
  }, 40_000);

  it("follows navigation events from the backend", async () => {
    const { backend } = renderApp("/", demoState());
    await screen.findByRole("heading", { level: 1, name: "Dashboard" });
    await backend.emit("navigate", { route: "/recovery" });
    expect(await screen.findByRole("heading", { level: 1, name: "Recovery" })).toBeInTheDocument();
  });

  it("runs commands from the palette with the keyboard", async () => {
    const { user } = renderApp("/", demoState());
    await screen.findByRole("heading", { level: 1, name: "Dashboard" });
    await user.keyboard("{Meta>}k{/Meta}");
    await user.keyboard("Reports{Enter}");
    expect(await screen.findByRole("heading", { level: 1, name: "Reports" })).toBeInTheDocument();
  });
});

describe("appearance", () => {
  it("applies theme and accent, and saves them", async () => {
    const { user, backend } = renderApp("/settings?section=appearance");
    await waitFor(() => expect(html.dataset.theme).toBe("dark"));
    await user.click(await screen.findByRole("radio", { name: "Light" }));
    expect(html.dataset.theme).toBe("light");
    await waitFor(() => expect(backend.state.boot.settings.appearance.theme).toBe("light"));
    expect(html.style.getPropertyValue("--accent")).toBe("#8B5CF6");
  });

  it("follows the system theme and the reduced motion preference", async () => {
    Object.assign(media, { dark: true, reduced: true });
    const state = emptyState();
    state.boot.settings.appearance.theme = "system";
    renderApp("/", state);
    await waitFor(() => expect(html.dataset.theme).toBe("dark"));
    expect(html.dataset.motion).toBe("off");
  });

  it("switches language immediately", async () => {
    const { user, backend } = renderApp("/settings?section=general");
    await user.selectOptions(await screen.findByRole("combobox", { name: "Language" }), "pt-PT");
    expect(await screen.findByRole("heading", { level: 1, name: "Geral" })).toBeInTheDocument();
    expect(html.lang).toBe("pt-PT");
    await waitFor(() => expect(backend.state.boot.settings.general.language).toBe("pt-PT"));
  });
});

describe("empty and error states", () => {
  it.each([
    ["/locations", "locations.empty"],
    ["/rules", "rules.empty"],
    ["/history", "dashboard.noSession"],
    ["/recovery", "recovery.empty"],
    ["/reports", "reports.empty"],
    ["/notifications", "notifications.empty"],
  ])("shows an empty state on %s", async (route, key) => {
    renderApp(route);
    expect(await screen.findByText(i18n.t(key))).toBeInTheDocument();
  });

  it("explains a failed request and can retry", async () => {
    const { user, backend } = renderApp("/rules");
    backend.override("list_rules", fail("db_error"));
    await backend.emit("data:changed", { entity: "rules" });
    expect(await screen.findByText(i18n.t("errors.db_error"))).toBeInTheDocument();
    backend.override("list_rules", () => []);
    await user.click(screen.getByRole("button", { name: i18n.t("common.retry") }));
    expect(await screen.findByText(i18n.t("rules.empty"))).toBeInTheDocument();
  });

  it("reports a failed start instead of a blank window", async () => {
    renderApp("/", undefined, (backend) => backend.override("bootstrap", fail("db_error")));
    expect(await screen.findByText(i18n.t("errors.db_error"))).toBeInTheDocument();
  });

  it("shows indeterminate progress when the total is unknown", async () => {
    const state = emptyState();
    state.tasks = [task({ kind: "index", locationId: null, total: null, etaMs: null })];
    renderApp("/tray", state);
    const bar = await screen.findByRole("progressbar");
    expect(bar).not.toHaveAttribute("aria-valuenow");
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
  });
});
