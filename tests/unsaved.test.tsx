import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ruleFromFile } from "@/lib/ruleDefaults";
import { useUi } from "@/stores/ui";
import { demoState } from "./mock/state";
import { renderApp } from "./render";

const backdrop = () => fireEvent.mouseDown(screen.getByRole("dialog").parentElement!);
const asked = () => screen.findByRole("alertdialog", { name: "Discard your changes?" });
const answer = async (user: UserEvent, name: string) => user.click(within(await asked()).getByRole("button", { name }));

const EDITORS: [string, string, (user: UserEvent) => Promise<void>, string][] = [
  ["rule", "/rules", async (u) => u.click(await screen.findByRole("button", { name: "New rule" })), "Name"],
  [
    "location",
    "/locations",
    async (u) => {
      await u.click((await screen.findAllByRole("button", { name: /^More actions/ }))[0]!);
      await u.click(await screen.findByRole("menuitem", { name: "Edit" }));
    },
    "Name",
  ],
  [
    "category",
    "/categories",
    async (u) => u.click(await screen.findByRole("button", { name: "New category" })),
    "Name",
  ],
  [
    "extension",
    "/extensions",
    async (u) => u.click(await screen.findByRole("button", { name: "New extension" })),
    "Extension",
  ],
  [
    "profile",
    "/settings?section=security",
    async (u) => u.click(await screen.findByRole("button", { name: "New profile" })),
    "Name",
  ],
];

describe("unsaved changes", () => {
  it.each(EDITORS)("asks before closing the %s editor", async (_, route, open, field) => {
    const { user } = renderApp(route, demoState());
    await open(user);
    await screen.findByRole("dialog");
    backdrop();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await open(user);
    const input = within(await screen.findByRole("dialog")).getByRole("textbox", { name: field });
    await user.type(input, "draft");
    backdrop();
    await answer(user, "Cancel");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
    await answer(user, "Cancel");
    expect((input as HTMLInputElement).value).toContain("draft");
    input.focus();
    await user.keyboard("{Escape}");
    await answer(user, "Discard");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("ignores shortcuts and drops behind a dialog, and asks when the backend navigates", async () => {
    const { user, backend } = renderApp("/rules", demoState());
    await user.click(await screen.findByRole("button", { name: "New rule" }));
    await user.type(screen.getByRole("textbox", { name: "Name" }), "draft");
    await user.keyboard("{Meta>}3{/Meta}{Meta>}y{/Meta}{Meta>},{/Meta}{Meta>}k{/Meta}");
    await act(() => backend.emit("drop:paths", { token: "x", items: [] }));
    expect(window.location.hash).toBe("#/rules");
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(useUi.getState()).toMatchObject({ overlay: null, drop: null });

    await act(() => backend.emit("navigate", { route: "/recovery" }));
    await answer(user, "Cancel");
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("draft");
    await act(() => backend.emit("navigate", { route: "/recovery" }));
    await answer(user, "Discard");
    expect(await screen.findByRole("heading", { level: 1, name: "Recovery" })).toBeInTheDocument();
  });
});

describe("opening an editor from a dropped file", () => {
  it("works when the page is already open and is not repeated afterwards", async () => {
    const { user, router } = renderApp("/rules", demoState());
    await screen.findByRole("button", { name: "New rule" });
    const prefill = ruleFromFile({ name: "a.pdf", locationId: "downloads" });
    await act(() => router.navigate("/rules", { state: { prefill } }));
    expect(await screen.findByRole("textbox", { name: "Name" })).toHaveValue(".pdf");
    await waitFor(() => expect(router.state.location.state).toBeNull());
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await act(() => router.navigate("/about"));
    await act(() => router.navigate(-1));
    await screen.findByRole("button", { name: "New rule" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the location editor on the locations page", async () => {
    const { router } = renderApp("/locations", demoState());
    await screen.findByRole("heading", { level: 1, name: "Locations" });
    await act(() => router.navigate("/locations", { state: { edit: "downloads" } }));
    expect(await screen.findByRole("dialog", { name: "Downloads" })).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.state).toBeNull());
  });
});
