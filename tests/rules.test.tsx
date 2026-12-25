import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { demoState } from "./mock/state";
import { renderApp } from "./render";

describe("rule editor", () => {
  it("builds a rule with a nested group and saves it", async () => {
    const { user, backend } = renderApp("/rules");
    await user.click((await screen.findAllByRole("button", { name: "New rule" }))[0]!);
    const dialog = await screen.findByRole("dialog", { name: "New rule" });
    const ui = within(dialog);

    await user.click(ui.getByRole("button", { name: "Save" }));
    expect(ui.getByRole("alert")).toHaveTextContent("name");
    expect(backend.callsTo("save_rule")).toEqual([]);

    await user.type(ui.getByRole("textbox", { name: "Name" }), "Invoices");
    await user.type(ui.getByRole("textbox", { name: "Value" }), "pdf");
    await user.click(ui.getByRole("button", { name: "Add group" }));
    const group = ui.getAllByRole("group", { name: "Condition group" })[1]!;
    await user.selectOptions(within(group).getByRole("combobox", { name: "Property" }), "size");
    if (ui.queryAllByRole("button", { name: "Remove action" }).length === 0) {
      await user.click(ui.getByRole("button", { name: "Add action" }));
      await user.click(await screen.findByRole("menuitem", { name: "Move to category" }));
    }
    await user.click(ui.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(backend.callsTo("save_rule")).toHaveLength(1));
    expect(backend.callsTo("save_rule")[0]!.input).toMatchObject({
      id: null,
      name: "Invoices",
      conditions: [
        { type: "condition", field: "extension", op: "equals", value: "pdf" },
        { type: "group", match: "any", conditions: [{ field: "size", op: "gt", value: "10000000" }] },
      ],
      actions: [{ type: "moveToCategory" }],
    });
    expect(await screen.findByRole("article", { name: "Invoices" })).toBeInTheDocument();
  });

  it("tests a rule without saving it", async () => {
    const { user, backend } = renderApp("/rules", demoState());
    await user.click(await screen.findByRole("button", { name: "Faturas em PDF" }));
    await user.click(await screen.findByRole("button", { name: "Test" }));
    expect(await screen.findByText("3 of 140 files match")).toBeInTheDocument();
    expect(backend.callsTo("save_rule")).toEqual([]);
  });

  it("turns a rule off from the list and keeps its contents", async () => {
    const { user, backend } = renderApp("/rules", demoState());
    await user.click(await screen.findByRole("switch", { name: "Enable Faturas em PDF" }));
    await waitFor(() =>
      expect(backend.state.rules.find((r) => r.id === "r1")).toMatchObject({ enabled: false, name: "Faturas em PDF" }),
    );
    expect(backend.state.rules.find((r) => r.id === "r1")?.conditions).toHaveLength(2);
  });
});
