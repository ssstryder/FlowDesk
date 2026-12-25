import { create } from "zustand";
import type { DropEvent } from "@/types/ipc";

export type Overlay = "palette" | "shortcuts" | "quick" | null;

interface UiStore {
  overlay: Overlay;
  quickMode: "organize" | "simulate";
  preview: string | null;
  dropHover: boolean;
  drop: DropEvent | null;
  open: (overlay: Overlay, mode?: "organize" | "simulate") => void;
  setPreview: (path: string | null) => void;
  setDropHover: (active: boolean) => void;
  setDrop: (drop: DropEvent | null) => void;
}

export const useUi = create<UiStore>((set) => ({
  overlay: null,
  quickMode: "organize",
  preview: null,
  dropHover: false,
  drop: null,
  open: (overlay, mode) => set((s) => ({ overlay, quickMode: mode ?? s.quickMode })),
  setPreview: (preview) => set({ preview }),
  setDropHover: (dropHover) => set({ dropHover }),
  setDrop: (drop) => set({ drop, dropHover: false }),
}));
