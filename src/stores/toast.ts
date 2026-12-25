import { create } from "zustand";

export type ToastTone = "info" | "success" | "warning" | "error";
export interface Toast {
  id: number;
  tone: ToastTone;
  text: string;
  action?: { label: string; run: () => void };
}

let nextId = 1;
export const useToasts = create<{ toasts: Toast[]; dismiss: (id: number) => void }>((set) => ({
  toasts: [],
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}));

export function toast(tone: ToastTone, text: string, action?: Toast["action"]) {
  const id = nextId++;
  useToasts.setState((s) => ({ toasts: [...s.toasts.slice(-3), { id, tone, text, action }] }));
  setTimeout(() => useToasts.getState().dismiss(id), tone === "error" || action ? 9000 : 4500);
}
