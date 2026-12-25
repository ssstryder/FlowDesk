import type { TFunction } from "i18next";
import type { AppError } from "@/types/ipc";

export function toAppError(e: unknown): AppError {
  if (e && typeof e === "object" && "code" in e) {
    const { code, message } = e as { code: unknown; message?: unknown };
    return { code: String(code), message: String(message ?? "") };
  }
  return { code: "internal", message: e instanceof Error ? e.message : String(e ?? "") };
}

/** Known codes are translated; unknown ones fall back to a generic text plus the backend message. */
export function errorText(t: TFunction, e: unknown): string {
  const { code, message } = toAppError(e);
  const known = t(`errors.${code}`, { defaultValue: "" });
  if (known && code !== "internal") return known;
  return message ? `${t("errors.unknown")} ${message}` : t("errors.unknown");
}
