import { readFileSync } from "node:fs";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { watchProblem } from "@/components/widgets/watchMode";
import { ACCENTS, readableOn } from "@/lib/color";
import { createFormatters } from "@/lib/format";
import { useUi } from "@/stores/ui";
import type { ExtensionInfo, StorageNode } from "@/types/ipc";
import { fail } from "./mock/backend";
import { demoState, location } from "./mock/state";
import { renderApp } from "./render";

const alert = (text = "Couldn’t load this") =>
  waitFor(() => {
    const found = screen.getAllByRole("alert").find((a) => a.textContent?.includes(text));
    expect(found).toBeDefined();
    return found!;
  });

describe("failed queries", () => {
  it("shows an error with retry in the notification centre", async () => {
    const { user, backend } = renderApp("/about", demoState(), (b) => b.override("list_notifications", fail("io")));
    await user.click(await screen.findByRole("button", { name: "Notifications" }));
    const box = await alert();
    expect(screen.queryByText("No notifications")).not.toBeInTheDocument();
    const { notifications } = backend.state;
    backend.override("list_notifications", () => ({ items: notifications, total: notifications.length, unread: 0 }));
    await user.click(within(box).getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });

  it("does not offer to add a location in the menu bar panel when loading failed", async () => {
    renderApp("/tray", demoState(), (b) => {
      for (const cmd of ["dashboard", "list_locations", "list_notifications"]) b.override(cmd, fail("io"));
    });
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Try again" })).toHaveLength(3));
    expect(screen.queryByRole("button", { name: "Add location" })).not.toBeInTheDocument();
    expect(screen.queryByText("Never")).not.toBeInTheDocument();
  });

  it("shows a failed search in the palette, and Enter on retry does not run an action", async () => {
    const { user, backend } = renderApp("/about", demoState(), (b) => b.override("search", fail("io")));
    await screen.findByRole("heading", { level: 1 });
    act(() => useUi.setState({ overlay: "palette" }));
    await user.type(await screen.findByRole("combobox", { name: "Search and run actions" }), "zzz");
    const retry = within(await alert()).getByRole("button", { name: "Try again" });
    expect(screen.queryByText("Nothing found")).not.toBeInTheDocument();
    backend.override("search", () => []);
    retry.focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByText("Nothing found")).toBeInTheDocument();
  });

  it("keeps the similar groups already loaded when a later page fails", async () => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(private run: (e: { isIntersecting: boolean }[]) => void) {}
        observe() {
          this.run([{ isIntersecting: true }]);
        }
        disconnect() {}
      },
    );
    try {
      const { backend } = renderApp("/duplicates?tab=similar", demoState(), (b) => {
        const { similar } = b.state;
        b.override("similar_groups", ({ offset }) => {
          if (offset > 0) throw { code: "io", message: "" };
          return { items: similar, total: similar.length + 5 };
        });
      });
      await alert("Couldn’t load the rest.");
      expect(screen.getByText("94% similar")).toBeInTheDocument();
      await new Promise((done) => setTimeout(done, 100));
      expect(backend.callsTo("similar_groups")).toHaveLength(2);
    } finally {
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          observe() {}
          disconnect() {}
        },
      );
    }
  });
});

describe("fields", () => {
  const openWatch = async () => {
    const state = demoState();
    const inbox = location("a", "Inbox", "folder", "custom");
    Object.assign(inbox.settings.watch, { mode: "custom", times: ["18:00"], weekdays: [1, 2] });
    state.locations = [inbox];
    const app = renderApp("/monitoring", state);
    await screen.findByRole("combobox", { name: "When to organise" });
    return app;
  };

  it("keeps decimals out of whole numbers", async () => {
    const { user } = await openWatch();
    const input = screen.getByRole("spinbutton", { name: "Maximum files per run" });
    const before = (input as HTMLInputElement).value;
    await user.clear(input);
    await user.type(input, "1.5");
    expect(input).toHaveValue(15);
    fireEvent.input(input, { target: { value: "2.5" } });
    fireEvent.blur(input);
    expect(input).toHaveValue(Number(before));
  });

  it("flags an invalid time and keeps the text", async () => {
    const { user } = await openWatch();
    const input = screen.getByRole("textbox", { name: "Times" });
    await user.type(input, "25:00{Enter}");
    expect(input).toHaveValue("25:00");
    expect(input).toBeInvalid();
    expect(screen.getByRole("alert")).toHaveTextContent("Type a valid time");
    await user.clear(input);
    await user.type(input, "930{Enter}");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("09:30")).toBeInTheDocument();
  });

  it("does not save a schedule without days or times", async () => {
    const { user } = await openWatch();
    for (const day of within(screen.getByRole("group", { name: "Days of the week" })).getAllByRole("button"))
      if (day.getAttribute("aria-pressed") === "true") await user.click(day);
    expect(screen.getByRole("alert")).toHaveTextContent("Choose at least one day");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    const { watch } = location("a", "A", "folder", "custom").settings;
    expect(watchProblem({ ...watch, mode: "daily", times: [] })).toBe("noTimes");
    expect(watchProblem({ ...watch, mode: "daily", times: ["09:00"], weekdays: [] })).toBeNull();
  });

  it("asks before closing when text was typed but not passed on", async () => {
    const { user, router } = renderApp("/locations", demoState());
    await screen.findByRole("heading", { level: 1, name: "Locations" });
    await act(() => router.navigate("/locations", { state: { edit: "downloads" } }));
    const depth = await screen.findByRole("spinbutton");
    await waitFor(() => expect(router.state.location.state).toBeNull());
    await user.type(depth, "7");
    await user.keyboard("{Escape}");
    expect(await screen.findByRole("alertdialog", { name: "Discard your changes?" })).toBeInTheDocument();
  });

  it("shows keyboard focus around tag fields", async () => {
    await openWatch();
    const box = screen.getByRole("textbox", { name: "Times" }).parentElement!;
    expect(box.className).toContain("has-[input:focus-visible]:outline-2");
  });
});

describe("pages", () => {
  it("offers to edit an extension that already exists instead of replacing it", async () => {
    const pdf: ExtensionInfo = {
      extension: "pdf",
      mime: null,
      categoryId: "documents",
      defaultCategoryId: "documents",
      overridden: false,
      ignored: false,
      protected: true,
      localContent: true,
      aiAllowed: true,
      fileCount: 3,
      totalSize: 10,
      ruleCount: 0,
    };
    const { user, backend } = renderApp("/extensions", { ...demoState(), extensions: [pdf] });
    await screen.findByRole("grid");
    await user.click(screen.getByRole("button", { name: "New extension" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByRole("textbox", { name: "Extension" }), ".PDF");
    expect(within(dialog).getByText("The extension .pdf already exists")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Save" })).toBeDisabled();
    await user.click(within(dialog).getByRole("button", { name: "Edit .pdf" }));
    expect(await screen.findByRole("dialog", { name: ".pdf" })).toBeInTheDocument();
    expect(backend.callsTo("save_extension")).toEqual([]);
  });

  it("puts the dashboard back when saving the layout fails", async () => {
    const { user, backend } = renderApp("/", demoState(), (b) => b.override("save_layout", fail("io")));
    await user.click(await screen.findByRole("button", { name: "Customise" }));
    const remove = await screen.findAllByRole("button", { name: /^Hide / });
    await user.click(remove[0]!);
    await waitFor(() => expect(backend.callsTo("save_layout")).toHaveLength(1));
    await waitFor(() => expect(screen.getAllByRole("button", { name: /^Hide / })).toHaveLength(remove.length));
    expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);
  });

  it("keeps the notifications on screen while more load", async () => {
    const state = demoState();
    const [first] = state.notifications;
    state.notifications = Array.from({ length: 150 }, (_, i) => ({ ...first!, id: `n${i}` }));
    const { user, backend } = renderApp("/notifications", state);
    const more = await screen.findByRole("button", { name: "Show more" });
    let release = () => {};
    const all = state.notifications;
    backend.override(
      "list_notifications",
      () => new Promise((done) => (release = () => done({ items: all, total: 150, unread: 0 }))),
    );
    await user.click(more);
    await waitFor(() => expect(more).toBeDisabled());
    expect(more).toBeInTheDocument();
    await act(async () => release());
    await waitFor(() => expect(more).not.toBeInTheDocument());
  });

  it("says when a folder has more items than it shows", async () => {
    const nodes = Array.from({ length: 450 }, (_, i): StorageNode => ({
      name: `f${i}`,
      path: `/f${i}`,
      isDir: false,
      size: 1000 - i,
      allocated: 1000,
      fileCount: 1,
    }));
    const { user } = renderApp("/storage", demoState(), (b) => b.override("storage_children", () => nodes));
    const note = await screen.findByText("Showing the 300 largest of 450");
    expect(screen.queryByText("f449")).not.toBeInTheDocument();
    await user.click(within(note).getByRole("button", { name: "Show more" }));
    expect(screen.getByText("f449")).toBeInTheDocument();
    expect(screen.queryByText(/largest of/)).not.toBeInTheDocument();
  });

  it("sorts text from A to Z and numbers from the highest on the first click", async () => {
    const { user } = renderApp("/large-files", demoState());
    const head = async (name: string) => {
      await user.click(await screen.findByRole("button", { name }));
      return screen.getByRole("columnheader", { name });
    };
    expect(await head("Name")).toHaveAttribute("aria-sort", "ascending");
    expect(await head("Size")).toHaveAttribute("aria-sort", "descending");
    expect(await head("Modified")).toHaveAttribute("aria-sort", "descending");
  });

  it("reports a partial undo without a cancel button", async () => {
    const { user, backend } = renderApp("/history?session=s1", demoState());
    backend.override("undo_session", () => ({
      reverted: 1,
      skipped: [{ operationId: "o", name: "a.pdf", error: { code: "origin_unavailable", message: "" } }],
    }));
    await user.click(await screen.findByRole("button", { name: "Undo this run" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Undo" }));
    const report = await screen.findByRole("alertdialog", { name: /^Undone: 1/ });
    expect(within(report).queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
    await user.click(within(report).getByRole("button", { name: "Done" }));
    await waitFor(() => expect(report).not.toBeInTheDocument());
  });
});

describe("narrow columns", () => {
  it("fit the time in a short date", () => {
    const iso = "2026-12-25T15:04:00";
    expect(createFormatters("en").dateTimeShort(iso)).toMatch(/^12\/25\/26, 3:04\sPM$/);
    expect(createFormatters("pt-PT").dateTimeShort(iso)).toBe("25/12/26, 15:04");
  });
});

describe("light theme", () => {
  // The same maths as color-mix(in oklab, accent N%, black): black is zero, so every channel is scaled in OKLab.
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16) / 255)) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const css = readFileSync("src/styles/tokens.css", "utf8");
  const light = css.slice(css.indexOf('data-theme="light"'));
  const share = (from: string, name: string) =>
    Number(new RegExp(`${name}: color-mix\\(in oklab, var\\(--accent\\) (\\d+)%, black`).exec(from)![1]) / 100;

  it.each(ACCENTS)("keeps %s readable", (accent) => {
    // Scaling OKLab by p scales linear light by p³.
    const mixed = (p: number) => luminance(accent) * p ** 3;
    const page = luminance("#eef0f6");
    expect(ratio(mixed(share(light, "--c-accent-text")), page)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(mixed(share(light, "--c-accent")), page)).toBeGreaterThanOrEqual(3);
    expect(ratio(mixed(share(css, "--accent-strong")), luminance(readableOn(accent)))).toBeGreaterThanOrEqual(4.5);
  });
});
