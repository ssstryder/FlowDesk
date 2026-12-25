import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { clearMocks } from "@tauri-apps/api/mocks";
import { afterEach, beforeEach, vi } from "vitest";
import i18n from "@/i18n/config";
import { useConfirm } from "@/stores/confirm";
import { useTasks } from "@/stores/tasks";
import { useToasts } from "@/stores/toast";
import { useUi } from "@/stores/ui";

// jsdom has no layout, so the virtual table and charts need a size to render anything.
Object.defineProperties(HTMLElement.prototype, {
  offsetHeight: { configurable: true, get: () => 600 },
  offsetWidth: { configurable: true, get: () => 1000 },
  clientHeight: { configurable: true, get: () => 600 },
  clientWidth: { configurable: true, get: () => 1000 },
});
HTMLElement.prototype.scrollIntoView = () => undefined;
HTMLElement.prototype.scrollTo = () => undefined;
class Observer {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
vi.stubGlobal("ResizeObserver", Observer);
vi.stubGlobal("IntersectionObserver", Observer);

export const media = { dark: false, reduced: false };
window.matchMedia = (query: string) =>
  ({
    matches: query.includes("dark") ? media.dark : query.includes("reduce") ? media.reduced : false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }) as unknown as MediaQueryList;

const stores = [useConfirm, useTasks, useToasts, useUi].map((s) => [s, s.getInitialState()] as const);
beforeEach(async () => {
  for (const [store, initial] of stores) (store.setState as (s: unknown, replace: true) => void)(initial, true);
  Object.assign(media, { dark: false, reduced: false });
  localStorage.clear();
  sessionStorage.clear();
  window.location.hash = "";
  await i18n.changeLanguage("en");
});
afterEach(async () => {
  cleanup();
  // Event listeners are removed asynchronously and still need the mocked bridge.
  await new Promise((done) => setTimeout(done, 0));
  clearMocks();
});
