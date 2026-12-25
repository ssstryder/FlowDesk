import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { demoState } from "./mock/state";
import { renderApp } from "./render";

async function openPlan() {
  const app = renderApp("/organize?location=downloads", demoState());
  await app.user.click(await screen.findByRole("button", { name: "Simulate" }));
  await screen.findByRole("heading", { level: 1, name: "Simulation: Downloads" });
  return app;
}

describe("simulation", () => {
  it("lists where files would go without moving anything", async () => {
    const { backend } = await openPlan();
    const table = await screen.findByRole("grid", { name: "Files in the simulation" });
    expect(within(table).getByText("Fatura EDP março.pdf")).toBeInTheDocument();
    expect(backend.callsTo("execute_plan")).toEqual([]);
    expect(backend.callsTo("organize_location")).toEqual([]);
  });

  it("applies a category chosen by hand", async () => {
    const { user, backend } = await openPlan();
    await user.selectOptions(await screen.findByRole("combobox", { name: "Category of dados.xyz123" }), "archives");
    await waitFor(() =>
      expect(backend.callsTo("override_plan_item")).toEqual([
        expect.objectContaining({ itemId: 12, categoryId: "archives" }),
      ]),
    );
  });

  it("only runs the plan after confirmation", async () => {
    const { user, backend } = await openPlan();
    await user.click(screen.getByRole("button", { name: "Run plan" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(backend.callsTo("execute_plan")).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Run plan" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Run plan" }));
    await waitFor(() => expect(backend.callsTo("execute_plan")).toHaveLength(1));
  });
});

describe("dropped items", () => {
  it("never start anything by themselves", async () => {
    const { backend } = renderApp("/", demoState());
    await screen.findByRole("heading", { level: 1, name: "Dashboard" });
    await backend.emit("drop:paths", {
      token: "t",
      items: [{ index: 0, name: "Novos", path: "/Users/demo/Novos", isDir: true, insideLocationId: null }],
    });
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Novos")).toBeInTheDocument();
    for (const cmd of ["organize_location", "simulate_location", "add_dropped_location"])
      expect(backend.callsTo(cmd)).toEqual([]);
  });
});
