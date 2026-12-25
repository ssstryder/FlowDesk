import type { ReactNode } from "react";
import { create } from "zustand";

export interface ConfirmOptions {
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  /** Only informs, so there is nothing to cancel. */
  info?: boolean;
  /** The user must type this word before the button is enabled. */
  typed?: string;
}
interface ConfirmStore {
  request: (ConfirmOptions & { resolve: (ok: boolean) => void }) | null;
  settle: (ok: boolean) => void;
}

export const useConfirm = create<ConfirmStore>((set, get) => ({
  request: null,
  settle: (ok) => {
    get().request?.resolve(ok);
    set({ request: null });
  },
}));

export const confirm = (options: ConfirmOptions) =>
  new Promise<boolean>((resolve) => {
    useConfirm.getState().request?.resolve(false);
    useConfirm.setState({ request: { ...options, resolve } });
  });
