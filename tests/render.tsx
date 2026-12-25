import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "@/app/App";
import { createAppRouter } from "@/app/router";
import { installBackend, type MockBackend } from "./mock/backend";
import type { MockState } from "./mock/state";

/** Renders the whole app at a route, with the real router, stores and IPC client. */
export function renderApp(route = "/", state?: MockState, prepare?: (backend: MockBackend) => void) {
  const backend = installBackend(state);
  prepare?.(backend);
  window.location.hash = `#${route}`;
  const router = createAppRouter();
  return { backend, router, user: userEvent.setup(), ...render(<App router={router} />) };
}
