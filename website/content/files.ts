/** Fictional files used by every demonstration on the site. Nothing here comes from a visitor's computer. */
export const CATEGORIES = {
  documents: { icon: "document", hue: "violet" },
  invoices: { icon: "document", hue: "violet" },
  work: { icon: "document", hue: "violet" },
  university: { icon: "document", hue: "violet" },
  presentations: { icon: "document", hue: "violet" },
  photos: { icon: "image", hue: "cyan" },
  screenshots: { icon: "image", hue: "cyan" },
  videos: { icon: "video", hue: "pink" },
  archives: { icon: "archive", hue: "amber" },
  installers: { icon: "installer", hue: "slate" },
  code: { icon: "code", hue: "green" },
  unknown: { icon: "unknown", hue: "slate" },
} as const;
export type CategoryId = keyof typeof CATEGORIES;
export type FileKind = (typeof CATEGORIES)[CategoryId]["icon"];
export type Hue = (typeof CATEGORIES)[CategoryId]["hue"];

export const kindOf = (name: string): FileKind => {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["png", "jpg", "jpeg", "heic"].includes(ext)) return "image";
  if (["mov", "mp4"].includes(ext)) return "video";
  if (["zip", "7z", "rar"].includes(ext)) return "archive";
  if (["dmg", "pkg"].includes(ext)) return "installer";
  if (["pdf", "docx", "pptx", "xlsx", "txt", "md"].includes(ext)) return "document";
  return "unknown";
};

export interface DemoFile {
  id: string;
  name: string;
  /** Size in KB. */
  size: number;
  /** What local classification decides. */
  local: CategoryId;
  /** What the simulated AI decides for files the local engine is unsure about. */
  ai?: CategoryId;
  duplicateOf?: string;
  /** Development projects are never touched. */
  isProject?: boolean;
}
export type DemoFolder = "downloads" | "desktop" | "documents";

export const DEMO_FILES: Record<DemoFolder, DemoFile[]> = {
  downloads: [
    { id: "d1", name: "invoice_2026.pdf", size: 184, local: "invoices" },
    { id: "d2", name: "IMG_4821.jpg", size: 5900, local: "photos" },
    { id: "d3", name: "video_final.mov", size: 912000, local: "videos" },
    { id: "d4", name: "archive.zip", size: 74200, local: "archives" },
    { id: "d5", name: "installer.dmg", size: 212000, local: "installers" },
    { id: "d6", name: "Screenshot 2026.png", size: 2400, local: "screenshots" },
    { id: "d7", name: "invoice_2026 (1).pdf", size: 184, local: "invoices", duplicateOf: "d1" },
    { id: "d8", name: "scan_0042.pdf", size: 1300, local: "documents", ai: "university" },
    { id: "d9", name: "notes_final.docx", size: 96, local: "documents", ai: "work" },
    { id: "d10", name: "export.xyz", size: 9, local: "unknown" },
  ],
  desktop: [
    { id: "k1", name: "Screenshot 14.02.png", size: 1800, local: "screenshots" },
    { id: "k2", name: "Screenshot 14.05.png", size: 2100, local: "screenshots" },
    { id: "k3", name: "pitch_deck.pptx", size: 18400, local: "presentations" },
    { id: "k4", name: "portfolio-site", size: 48000, local: "code", isProject: true },
    { id: "k5", name: "clip_01.mp4", size: 64000, local: "videos" },
    { id: "k6", name: "IMG_0093.heic", size: 3100, local: "photos" },
    { id: "k7", name: "draft_v2.docx", size: 122, local: "documents", ai: "university" },
  ],
  documents: [
    { id: "o1", name: "invoice_march.pdf", size: 210, local: "invoices" },
    { id: "o2", name: "invoice_april.pdf", size: 205, local: "invoices" },
    { id: "o3", name: "quarterly_report.docx", size: 1200, local: "work" },
    { id: "o4", name: "lecture_04.pdf", size: 3200, local: "documents", ai: "university" },
    { id: "o5", name: "keynote.pptx", size: 22100, local: "presentations" },
    { id: "o6", name: "old_projects.zip", size: 318000, local: "archives" },
  ],
};
