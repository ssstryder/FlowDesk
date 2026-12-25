import { Archive, Code, FileText, Film, Image as ImageIcon, Package, FileQuestionMark, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { kindOf, type FileKind } from "@/content/files";

const ICONS: Record<FileKind, LucideIcon> = {
  document: FileText,
  image: ImageIcon,
  video: Film,
  archive: Archive,
  installer: Package,
  code: Code,
  unknown: FileQuestionMark,
};
const HUES: Record<FileKind, string> = {
  document: "violet",
  image: "cyan",
  video: "pink",
  archive: "amber",
  installer: "slate",
  code: "green",
  unknown: "slate",
};
export const hueVar = (kind: FileKind) => ({ "--h": `var(--hue-${HUES[kind]})` }) as CSSProperties;

export function KindIcon({ kind, size = 16 }: { kind: FileKind; size?: number }) {
  const Icon = ICONS[kind];
  return <Icon size={size} strokeWidth={1.75} aria-hidden className="shrink-0" style={{ ...hueVar(kind), color: "var(--h)" }} />;
}

/** A sheet of paper with the logo's folded corner. */
export function FileSheet({ name, size = 56 }: { name: string; size?: number }) {
  const kind = kindOf(name);
  const Icon = ICONS[kind];
  const ext = name.includes(".") ? name.split(".").pop()! : "";
  return (
    <span className="relative block shrink-0" style={{ ...hueVar(kind), width: size, height: size * 1.22 }} aria-hidden>
      <svg viewBox="0 0 50 61" className="absolute inset-0 size-full drop-shadow-[0_8px_14px_rgba(0,0,0,0.28)]">
        <path
          d="M8 .75h25.5L49.25 16.5V53a7.25 7.25 0 0 1-7.25 7.25H8A7.25 7.25 0 0 1 .75 53V8A7.25 7.25 0 0 1 8 .75Z"
          fill="var(--surface-elevated)"
          stroke="color-mix(in srgb, var(--h) 45%, transparent)"
          strokeWidth="1"
        />
        <path d="M33.500 .75V11a5.500 5.500 0 0 0 5.500 5.500h10.250Z" fill="color-mix(in srgb, var(--h) 40%, var(--surface-elevated))" />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-[6%] pt-[14%]" style={{ color: "var(--h)" }}>
        <Icon size={size * 0.36} strokeWidth={1.6} />
        <span className="font-mono font-medium" style={{ fontSize: Math.max(9, size * 0.17), lineHeight: 1 }}>
          {ext}
        </span>
      </span>
    </span>
  );
}
