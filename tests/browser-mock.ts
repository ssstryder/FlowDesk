/**
 * Runs the real app in a normal browser against the in-memory backend, for visual checks only.
 * npm run dev, then http://localhost:1420/tests/browser.html
 * Options: ?theme=light|dark &lang=pt-PT|en &state=demo|empty &onboarding=1 &dev=1 &busy=1
 */
import { installBackend } from "./mock/backend";
import { demoState, emptyState, task } from "./mock/state";

const params = new URLSearchParams(window.location.search);
const state = params.get("state") === "empty" || params.has("onboarding") ? emptyState() : demoState();
const { settings } = state.boot;
settings.appearance.theme = params.get("theme") === "light" ? "light" : "dark";
settings.general.language = params.get("lang") === "en" ? "en" : "pt-PT";
settings.general.onboardingDone = !params.has("onboarding");
state.boot.devMode = params.has("dev");
if (params.has("busy"))
  state.tasks.push(
    task(),
    task({ id: "task2", kind: "index", locationId: null, stage: "indexing", total: null, etaMs: null }),
  );

installBackend(state);
await import("../src/main");
