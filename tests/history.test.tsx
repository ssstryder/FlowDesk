import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fail } from "./mock/backend";
import { demoState, session } from "./mock/state";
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

describe("long lists", () => {
  const manyRuns = (n: number) => ({
    ...demoState(),
    sessions: Array.from({ length: n }, (_, i) => session(`old${i}`, { undoable: 0, moved: i })),
  });

  it("stops after a page fails, shows why and loads it on retry", async () => {
    const state = demoState();
    const { user, backend } = renderApp("/large-files", state, (b) => {
      b.override("list_files", ({ filter }) => {
        if ((filter as { offset: number }).offset > 0) throw { code: "permission_denied", message: "" };
        return { items: state.files.slice(0, 20), total: 40 };
      });
    });
    const retry = await screen.findByRole("button", { name: "Try again" });
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn’t load the rest.");
    expect(screen.getByRole("grid", { name: "Large files" })).toBeInTheDocument();
    await new Promise((done) => setTimeout(done, 200));
    expect(backend.callsTo("list_files")).toHaveLength(2);

    backend.override("list_files", ({ filter }) => {
      const { offset } = filter as { offset: number };
      return { items: state.files.slice(offset, offset + 20), total: 40 };
    });
    await user.click(retry);
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    expect(screen.getByRole("grid", { name: "Large files" })).toHaveAttribute("aria-rowcount", "41");
  });

  it("opens a run that is older than the first page", async () => {
    const { backend } = renderApp("/history?session=old450", manyRuns(460));
    expect(await screen.findByRole("button", { name: "Undo this run" })).toBeInTheDocument();
    expect(backend.callsTo("list_sessions").map((a) => a.offset)).toEqual([0, 200, 400]);
  });

  it("counts every run and searches all of them", async () => {
    const state = manyRuns(460);
    state.sessions[455]!.locationName = "Archive 2019";
    const { user } = renderApp("/history", state);
    expect(await screen.findByText("460 runs")).toBeInTheDocument();
    await user.type(screen.getByRole("searchbox", { name: "Filter by location" }), "2019");
    expect(await screen.findByText("Archive 2019")).toBeInTheDocument();
    expect(screen.getByText("1 run")).toBeInTheDocument();
  });
});
