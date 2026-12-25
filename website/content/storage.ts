/** Illustrative figures for the storage demonstration. Extensions add up to each category's total. */
export const STORAGE = [
  { id: "videos", value: 42.8, color: "#ec4899", old: 14.2, dupes: 3.1, ext: [["mov", 26.5], ["mp4", 13.9], ["mkv", 2.4]], large: [["trip_raw.mov", 11.8], ["interview_a.mov", 7.4], ["screen_recording.mp4", 4.2]] },
  { id: "images", value: 24.7, color: "#0ea5c6", old: 9.6, dupes: 2.4, ext: [["heic", 10.2], ["jpg", 8.1], ["png", 5.2], ["dng", 1.2]], large: [["panorama.dng", 0.4], ["poster_print.png", 0.3], ["IMG_4822.jpg", 0.1]] },
  { id: "documents", value: 18.4, color: "#8b5cf6", old: 6.9, dupes: 0.8, ext: [["pdf", 9.6], ["docx", 4.1], ["pptx", 3.2], ["xlsx", 1.5]], large: [["catalog_print.pdf", 1.6], ["keynote.pptx", 0.9], ["thesis_scans.pdf", 0.7]] },
  { id: "archives", value: 12.3, color: "#c98500", old: 8.8, dupes: 1.2, ext: [["zip", 8.7], ["7z", 2.3], ["rar", 1.3]], large: [["old_projects.zip", 3.4], ["photos_2019.zip", 2.8], ["site-backup.7z", 1.1]] },
  { id: "other", value: 8.1, color: "#64748b", old: 3.7, dupes: 0.3, ext: [["dmg", 5.2], ["mp3", 1.8], ["ttf", 1.1]], large: [["installer.dmg", 2.1], ["editor.dmg", 1.3], ["podcast-ep12.mp3", 0.1]] },
] as const;
export type StorageId = (typeof STORAGE)[number]["id"];
export const STORAGE_TOTAL = STORAGE.reduce((s, c) => s + c.value, 0);
