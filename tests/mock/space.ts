import type * as T from "@/types/ipc";
import { ago, HOME } from "./state";

const MB = 1_000_000;
type Seed = [name: string, size: number, group: string, children?: Seed[]];
const TREE: Seed = [
  "demo",
  0,
  "",
  [
    [
      "Movies",
      0,
      "",
      [
        ["Férias 2025.mov", 38_200 * MB, "videos"],
        ["Aniversário.mp4", 12_400 * MB, "videos"],
        ["Projeto final.mov", 9_100 * MB, "videos"],
      ],
    ],
    [
      "Library",
      0,
      "",
      [
        [
          "Caches",
          0,
          "",
          [
            ["com.apple.Safari", 3_900 * MB, "other"],
            ["Homebrew", 2_600 * MB, "other"],
            ["com.spotify.client", 1_800 * MB, "other"],
          ],
        ],
        ["Application Support", 0, "", [["Modelos.bin", 14_600 * MB, "other"]]],
      ],
    ],
    [
      "Downloads",
      0,
      "",
      [
        ["Xcode_26.xip", 7_900 * MB, "installers"],
        ["Ubuntu.iso", 5_200 * MB, "installers"],
        ["fotos.zip", 2_300 * MB, "archives"],
      ],
    ],
    [
      "Projetos",
      0,
      "",
      [
        [
          "loja",
          0,
          "",
          [
            ["node_modules", 1_900 * MB, "other"],
            ["src.zip", 300 * MB, "archives"],
          ],
        ],
      ],
    ],
    [
      "Pictures",
      0,
      "",
      [
        ["Lisboa.raw", 6_100 * MB, "images"],
        ["Porto.raw", 4_700 * MB, "images"],
      ],
    ],
  ],
];
const isFolder = (s: Seed) =>
  s[3] !== undefined || ["node_modules", "com.apple.Safari", "Homebrew", "com.spotify.client"].includes(s[0]);
const sizeOf = (s: Seed): number => (s[3] ? s[3].reduce((n, c) => n + sizeOf(c), 0) : s[1]);

export function spaceSample(): { overview: T.SpaceOverview; levels: Record<number, T.SpaceLevel> } {
  const levels: Record<number, T.SpaceLevel> = {};
  const all: T.SpaceItem[] = [];
  let next = 0;
  const visit = (s: Seed, path: string, crumbs: T.SpaceLevel["crumbs"]): { item: T.SpaceItem; tile: T.SpaceTile } => {
    const id = next++;
    const size = sizeOf(s);
    const folder = isFolder(s);
    const trail = [...crumbs, { id, name: s[0] }];
    const kids = (s[3] ?? []).map((c) => visit(c, `${path}/${c[0]}`, trail)).sort((a, b) => b.item.size - a.item.size);
    const system = path.startsWith(`${HOME}/Library`) && !path.startsWith(`${HOME}/Library/Caches/`);
    const item: T.SpaceItem = {
      id,
      name: s[0],
      path,
      kind: folder ? "folder" : "file",
      size,
      files: 12,
      modifiedAt: ago(60 * 24 * 300),
      blocked: system || (crumbs.length < 2 && folder) ? "system" : null,
    };
    all.push(item);
    const tile: T.SpaceTile = {
      id,
      name: s[0],
      size,
      kind: item.kind,
      group: folder ? "" : s[2],
      children: kids.map((k) => k.tile),
    };
    if (folder)
      levels[id] = { id, path, size, files: 12, crumbs: trail, items: kids.map((k) => k.item), map: tile.children };
    return { item, tile };
  };
  const root = visit(TREE, HOME, []);
  const pick = (test: (x: T.SpaceItem) => boolean) => all.filter(test).sort((a, b) => b.size - a.size);
  const suggest = (
    kind: T.SpaceSuggestion["kind"],
    level: T.SpaceSuggestion["level"],
    items: T.SpaceItem[],
  ): T.SpaceSuggestion => ({
    kind,
    level,
    size: items.reduce((n, x) => n + x.size, 0),
    count: items.length,
    items,
  });
  return {
    levels,
    overview: {
      scanId: "scan-1",
      rootPath: HOME,
      scannedAt: ago(1),
      size: root.item.size,
      files: 184_213,
      folders: 21_480,
      unreadable: 2,
      volume: { mountPoint: "/", total: 494_000_000_000, available: 118_000_000_000 },
      types: [
        { extension: "mov", group: "videos", size: 47_300 * MB, count: 12 },
        { extension: "raw", group: "images", size: 10_800 * MB, count: 240 },
        { extension: "xip", group: "installers", size: 7_900 * MB, count: 1 },
      ],
      largest: pick((x) => x.kind === "file"),
      suggestions: [
        suggest(
          "caches",
          "safe",
          pick((x) => x.path.startsWith(`${HOME}/Library/Caches/`)),
        ),
        suggest(
          "dependencies",
          "rebuild",
          pick((x) => x.name === "node_modules"),
        ),
        suggest(
          "installers",
          "review",
          pick((x) => /\.(xip|iso)$/.test(x.name)),
        ),
      ],
    },
  };
}
