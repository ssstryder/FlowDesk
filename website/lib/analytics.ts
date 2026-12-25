export type AnalyticsEvent =
  | "download_clicked"
  | "early_access_clicked"
  | "demo_started"
  | "demo_completed"
  | "language_changed"
  | "documentation_opened";

type AnalyticsWindow = Window & {
  plausible?: (event: string) => void;
  umami?: { track: (event: string) => void };
};

/** Sends the event name only. Does nothing when no provider is configured. */
export function track(event: AnalyticsEvent) {
  if (typeof window === "undefined") return;
  const w = window as AnalyticsWindow;
  w.plausible?.(event);
  w.umami?.track(event);
}
