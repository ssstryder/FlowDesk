export type ThemeChoice = "dark" | "light" | "system";
export const THEME_KEY = "flowdesk-theme";
export const THEMES: ThemeChoice[] = ["dark", "light", "system"];

const isTheme = (v: unknown): v is ThemeChoice => THEMES.includes(v as ThemeChoice);
const listeners = new Set<() => void>();

export function readTheme(fallback: ThemeChoice): ThemeChoice {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return isTheme(saved) ? saved : fallback;
  } catch {
    return fallback;
  }
}
export function applyTheme(choice: ThemeChoice) {
  const dark = choice === "system" ? matchMedia("(prefers-color-scheme: dark)").matches : choice === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}
export function setTheme(choice: ThemeChoice) {
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  applyTheme(choice);
  listeners.forEach((l) => l());
}
export function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  const media = matchMedia("(prefers-color-scheme: dark)");
  const onSystem = () => {
    if (readTheme("dark") === "system") applyTheme("system");
    listener();
  };
  media.addEventListener("change", onSystem);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onSystem);
  };
}
/** Runs before first paint so the page never flashes the wrong theme. */
export const themeScript = (fallback: ThemeChoice) =>
  `(function(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}if(t!=="dark"&&t!=="light"&&t!=="system")t="${fallback}";var d=t==="system"?matchMedia("(prefers-color-scheme: dark)").matches:t==="dark";document.documentElement.dataset.theme=d?"dark":"light"})()`;
