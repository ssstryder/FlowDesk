import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { emptyState } from "./mock/state";
import { renderApp } from "./render";

const firstRun = () => {
  const state = emptyState();
  state.boot.settings.general.onboardingDone = false;
  return state;
};

describe("onboarding", () => {
  it("goes through every step, saves the choices and never starts organising", async () => {
    const { user, backend, router } = renderApp("/", firstRun());
    const next = () => user.click(screen.getByRole("button", { name: "Continue" }));
    const step = (name: RegExp) => screen.findByRole("heading", { level: 1, name });

    await step(/Welcome/);
    await user.click(screen.getByRole("button", { name: "Get started" }));
    await step(/language/);
    await next();
    await step(/look/);
    await next();
    await step(/folders/);
    await user.click(await screen.findByRole("button", { name: /Add .*Downloads/ }));
    await waitFor(() => expect(backend.state.locations).toHaveLength(1));
    await next();
    await step(/permission/);
    await next();
    await step(/left alone/);
    await user.click(await screen.findByRole("radio", { name: /Developer/ }));
    await waitFor(() => expect(backend.state.locations[0]?.settings.profileId).toBe("developer"));
    await next();
    await step(/Gemini/);
    expect(screen.getByRole("radio", { name: /without Gemini/ })).toBeChecked();
    await next();
    await step(/by itself/);
    expect(await screen.findByRole("combobox", { name: /Monitoring for/ })).toHaveValue("off");
    await next();
    await step(/all set/);
    await user.click(screen.getByRole("button", { name: "Open FlowDesk" }));

    await screen.findByRole("heading", { level: 1, name: "Dashboard" });
    expect(router.state.location.pathname).toBe("/");
    await waitFor(() => expect(backend.state.boot.settings.general.onboardingDone).toBe(true));
    expect(backend.state.boot.settings.ai.enabled).toBe(false);
    for (const cmd of ["organize_location", "simulate_location", "execute_plan"])
      expect(backend.callsTo(cmd)).toEqual([]);
  });
});
