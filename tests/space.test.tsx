import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { layoutSpace } from "@/lib/spaceMap";
import { demoState, emptyState } from "./mock/state";
import { spaceSample } from "./mock/space";
import { renderApp } from "./render";

describe("disk map", () => {
  it("scans, opens folders and only trashes what the user picked", async () => {
    const { user, backend } = renderApp("/space", demoState());
    await user.click(await screen.findByRole("button", { name: "Home folder" }));
    expect(backend.callsTo("scan_space")).toEqual([{ target: "home" }]);
    // Folders of the system can be opened but not picked.
    expect(await screen.findByRole("checkbox", { name: "Select Library" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Movies" }));
    await user.click(await screen.findByRole("checkbox", { name: "Select Aniversário.mp4" }));
    expect(screen.getByText(/1 item selected/)).toBeInTheDocument();
    expect(backend.callsTo("space_trash")).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Move to Trash" }));
    await waitFor(() => expect(backend.callsTo("space_trash")).toHaveLength(1));
    const [call] = backend.callsTo("space_trash");
    const movies = spaceSample().levels[1]!;
    expect(call).toEqual({ scanId: "scan-1", ids: [movies.items.find((x) => x.name === "Aniversário.mp4")!.id] });
    expect(await screen.findByText(/in the Trash/)).toBeInTheDocument();
    expect(screen.queryByText(/selected/)).not.toBeInTheDocument();
  });

  it("keeps the selection when the native confirmation is cancelled", async () => {
    const { user, backend } = renderApp("/space", {
      ...demoState(),
      space: spaceSample().overview,
      spaceLevels: spaceSample().levels,
    });
    backend.override("space_trash", () => null);
    await user.click(await screen.findByRole("radio", { name: "Where to clean" }));
    await user.click(screen.getAllByRole("button", { name: "Select all" })[0]!);
    expect(screen.getByText(/3 items selected/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Move to Trash" }));
    await waitFor(() => expect(backend.callsTo("space_trash")).toHaveLength(1));
    expect(screen.getByText(/3 items selected/)).toBeInTheDocument();
  });

  it("lays out every tile inside its box", () => {
    const { levels } = spaceSample();
    const placed = layoutSpace(levels[0]!.map, 800, 400, 0);
    expect(placed.length).toBeGreaterThan(8);
    for (const p of placed) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x + p.w).toBeLessThanOrEqual(800.01);
      expect(p.y + p.h).toBeLessThanOrEqual(400.01);
    }
  });
});

describe("similar files and backup folder", () => {
  it("shows similar files apart from exact copies, without space to recover", async () => {
    const { user, backend } = renderApp("/duplicates", demoState());
    await user.click(await screen.findByRole("radio", { name: "Similar" }));
    expect(await screen.findByText("Similar isn't identical")).toBeInTheDocument();
    expect(screen.getByText("94% similar")).toBeInTheDocument();
    expect(screen.queryByText(/recoverable/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Find similar files" }));
    expect(backend.callsTo("find_similar")).toHaveLength(1);
    expect(backend.callsTo("find_duplicates")).toEqual([]);
  });

  it("changes the backup folder through the native picker and back", async () => {
    const { user, backend } = renderApp("/settings?section=data", emptyState());
    await user.click(await screen.findByRole("button", { name: "Choose folder" }));
    expect(await screen.findByText("/Volumes/Backup/FlowDesk Backups")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Use the default" }));
    await waitFor(() => expect(backend.callsTo("reset_backup_folder")).toHaveLength(1));
  });
});
