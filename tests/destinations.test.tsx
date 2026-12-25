import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { demoState } from "./mock/state";
import { renderApp } from "./render";

it("asks to choose a restored destination again instead of calling it unavailable", async () => {
  const state = demoState();
  Object.assign(state.destinations[0]!, { exists: true, unconfirmed: true });
  renderApp("/settings?section=security", state);
  const row = (await screen.findByTitle(state.destinations[0]!.path)).closest("li")!;
  expect(within(row).getByText("needs confirming: choose the folder again")).toBeInTheDocument();
  expect(within(row).queryByText("unavailable")).not.toBeInTheDocument();
  // The system folder can be authorised again from the same page.
  expect(screen.getByRole("button", { name: "Authorise Documents" })).toBeInTheDocument();
});
