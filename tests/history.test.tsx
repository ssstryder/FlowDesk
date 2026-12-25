import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fail } from "./mock/backend";
import { demoState } from "./mock/state";
import { renderApp } from "./render";

describe("history", () => {
  it("undoes one session and reports the result", async () => {
    const { user, backend } = renderApp("/history?session=s1", demoState());
    await user.click(await screen.findByRole("button", { name: "Undo this run" }));
    expect(backend.callsTo("undo_session")).toEqual([]);
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(backend.callsTo("undo_session")).toEqual([{ id: "s1" }]));
    expect(await screen.findByText("11 files moved back")).toBeInTheDocument();
  });

  it("shows why an undo failed", async () => {
    const { user, backend } = renderApp("/history?session=s1", demoState());
    backend.override("undo_session", fail("origin_unavailable"));
    await user.click(await screen.findByRole("button", { name: "Undo this run" }));
    expect(backend.callsTo("undo_session")).toEqual([]);
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Undo" }));
    expect(await screen.findByText("The original folder is no longer available.")).toBeInTheDocument();
  });

  it("requires typing a word before a factory reset and offers a backup first", async () => {
    const { user, backend } = renderApp("/settings?section=data", demoState());
    await user.click(await screen.findByRole("button", { name: "Reset everything" }));
    const dialog = await screen.findByRole("alertdialog");
    const confirm = within(dialog).getByRole("button", { name: "Reset everything" });
    expect(confirm).toBeDisabled();
    await user.click(within(dialog).getByRole("button", { name: "Create backup" }));
    await waitFor(() => expect(backend.callsTo("create_backup")).toHaveLength(1));
    expect(backend.callsTo("clear_data")).toEqual([]);
    await user.type(within(dialog).getByRole("textbox"), "reset");
    await user.click(confirm);
    await waitFor(() => expect(backend.callsTo("clear_data")).toEqual([{ target: "factory" }]));
  });
});
