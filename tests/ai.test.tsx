import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fail } from "./mock/backend";
import { demoState, emptyState } from "./mock/state";
import { renderApp } from "./render";

const KEY = "test-key-not-real-1234";
const enabled = () => {
  const state = emptyState();
  state.boot.settings.ai.enabled = true;
  return state;
};
const stored = () => JSON.stringify({ ...localStorage, ...sessionStorage }) + document.cookie + window.location.href;

describe("Gemini settings", () => {
  it("hands the key to the backend once and keeps it nowhere else", async () => {
    const { user, backend, container } = renderApp("/ai", enabled());
    const input = await screen.findByLabelText("Gemini API key");
    expect(input).toHaveAttribute("type", "password");
    await user.type(input, KEY);
    await user.click(screen.getByRole("button", { name: "Show key" }));
    expect(input).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Save key" }));

    await screen.findByText("A key is stored in the Keychain");
    expect(screen.getByLabelText("Gemini API key")).toHaveValue("");
    expect(screen.getByLabelText("Gemini API key")).toHaveAttribute("type", "password");
    expect(container.innerHTML).not.toContain(KEY);
    expect(stored()).not.toContain(KEY);
    expect(backend.calls.filter((c) => JSON.stringify(c.args).includes(KEY)).map((c) => c.cmd)).toEqual(["set_ai_key"]);
  });

  it("explains a rejected key", async () => {
    const { user, backend } = renderApp("/ai", { ...enabled(), hasKey: true });
    backend.override("test_ai", fail("ai_invalid_key"));
    await user.click(await screen.findByRole("button", { name: "Test" }));
    expect(await screen.findByText("Google rejected the API key.")).toBeInTheDocument();
  });

  it("goes back to the previous level when the native confirmation of level 3 is refused", async () => {
    const { user, backend } = renderApp("/ai", enabled());
    const level3 = await screen.findByRole("radio", { name: /Level 3/ });
    const level1 = screen.getByRole("radio", { name: /Level 1/ });
    expect(screen.queryByRole("checkbox", { name: /level 3/ })).not.toBeInTheDocument();
    await user.click(level3);
    await waitFor(() => expect(level1).toBeChecked());
    expect(backend.calls.some((c) => c.cmd === "update_settings")).toBe(true);
    expect(backend.state.boot.settings.ai.privacyLevel).toBe(1);
    backend.state.confirmFullContent = true;
    await user.click(level3);
    await waitFor(() => expect(backend.state.boot.settings.ai.privacyLevel).toBe(3));
    expect(level3).toBeChecked();
  });
});

describe("privacy status", () => {
  const withGemini = (privacyLevel: number) => {
    const state = demoState();
    Object.assign(state.boot.settings.ai, { enabled: true, privacyLevel });
    return state;
  };
  const NOTHING = "No data from your files is sent";

  it("does not promise that nothing is sent while the status is unknown", async () => {
    let answer: () => void = () => undefined;
    const pending = new Promise<never>((_, reject) => (answer = () => reject({ code: "internal", message: "x" })));
    renderApp("/privacy", withGemini(1), (b) => b.override("ai_status", () => pending));
    await screen.findByRole("heading", { level: 1, name: "Privacy" });
    expect(screen.getByRole("button", { name: "Checking Gemini’s status…" })).toBeInTheDocument();
    expect(screen.queryByText(NOTHING)).not.toBeInTheDocument();
    answer();
    expect(await screen.findByRole("button", { name: "Couldn’t check Gemini’s status" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.queryByText(NOTHING)).not.toBeInTheDocument();
  });

  it("says so at once when the privacy level is 0", async () => {
    renderApp("/privacy", withGemini(0), (b) => b.override("ai_status", () => new Promise(() => undefined)));
    expect(await screen.findByText(NOTHING)).toBeInTheDocument();
    expect(screen.getByText("The privacy level is set to 0.")).toBeInTheDocument();
  });
});
