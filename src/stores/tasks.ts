import { create } from "zustand";
import type { Task } from "@/types/ipc";

interface TaskStore {
  tasks: Record<string, Task>;
  loaded: boolean;
  upsert: (task: Task) => void;
  load: (tasks: Task[]) => void;
}

export const useTasks = create<TaskStore>((set) => ({
  tasks: {},
  loaded: false,
  upsert: (task) => set((s) => ({ tasks: { ...s.tasks, [task.id]: task } })),
  // Live updates that arrived before the initial list win over it.
  load: (tasks) =>
    set((s) => ({ loaded: true, tasks: { ...Object.fromEntries(tasks.map((t) => [t.id, t])), ...s.tasks } })),
}));

export const isActive = (t: Task) => t.state === "queued" || t.state === "running" || t.state === "paused";
export const activeTasks = (tasks: Record<string, Task>) => Object.values(tasks).filter(isActive);
