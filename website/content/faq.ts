export const FAQ_KEYS = ["what", "delete", "gemini", "free", "undo", "rules", "projects", "offline", "folder", "windows", "upload", "portuguese"] as const;
export type FaqKey = (typeof FAQ_KEYS)[number];
