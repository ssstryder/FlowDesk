import type { SpaceTile } from "@/types/ipc";
import { treemap } from "./treemap";

export interface PlacedTile {
  key: string;
  tile: SpaceTile;
  /** Folder to open when the tile is clicked. */
  target: number;
  x: number;
  y: number;
  w: number;
  h: number;
  depth: number;
  /** The folder name is drawn above its contents. */
  header: boolean;
}
const HEADER = 16;
const GAP = 2;

/** Nested treemap in pixels. Folders too small to show their contents become a single block. */
export function layoutSpace(tiles: SpaceTile[], width: number, height: number, root: number): PlacedTile[] {
  const out: PlacedTile[] = [];
  const place = (
    list: SpaceTile[],
    parent: number,
    key: string,
    x: number,
    y: number,
    w: number,
    h: number,
    depth: number,
  ) => {
    treemap(list, (t) => t.size, w / h).forEach((r, i) => {
      const box = { x: x + (r.x / 100) * w, y: y + (r.y / 100) * h, w: (r.w / 100) * w, h: (r.h / 100) * h };
      if (box.w < 2 || box.h < 2) return;
      const id = `${key}/${r.item.id ?? `rest${i}`}`;
      const nested = r.item.children.length > 0 && box.w > 36 && box.h > 36;
      const target = r.item.kind === "folder" && r.item.id !== null ? r.item.id : parent;
      out.push({ key: id, tile: r.item, target, ...box, depth, header: nested });
      if (nested)
        place(
          r.item.children,
          target,
          id,
          box.x + GAP,
          box.y + HEADER,
          box.w - 2 * GAP,
          box.h - HEADER - GAP,
          depth + 1,
        );
    });
  };
  if (width > 0 && height > 0) place(tiles, root, "", 0, 0, width, height, 0);
  return out;
}
