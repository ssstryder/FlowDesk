import type { Category, ExtensionInfo, ProtectionProfile } from "@/types/ipc";

const BUILTIN: [string, string, string, string, string][] = [
  ["documents", "Documentos", "Documents", "file-text", "#6366F1"],
  ["documents.finance", "Finanças", "Finance", "landmark", "#22C55E"],
  ["documents.finance.invoices", "Faturas", "Invoices", "receipt-text", "#16A34A"],
  ["documents.work", "Trabalho", "Work", "briefcase", "#0EA5E9"],
  ["documents.university", "Faculdade", "University", "graduation-cap", "#F59E0B"],
  ["documents.contracts", "Contratos", "Contracts", "file-signature", "#EAB308"],
  ["documents.spreadsheets", "Folhas de cálculo", "Spreadsheets", "sheet", "#10B981"],
  ["images", "Imagens", "Images", "image", "#EC4899"],
  ["images.photos", "Fotografias", "Photos", "camera", "#F472B6"],
  ["images.screenshots", "Screenshots", "Screenshots", "monitor", "#DB2777"],
  ["videos", "Vídeos", "Videos", "film", "#EF4444"],
  ["audio", "Áudio", "Audio", "music", "#8B5CF6"],
  ["archives", "Arquivos", "Archives", "archive", "#A16207"],
  ["installers", "Instaladores", "Installers", "package", "#64748B"],
  ["projects", "Projetos", "Projects", "folder-kanban", "#14B8A6"],
  ["projects.code", "Programação", "Code", "code", "#38BDF8"],
  ["unknown", "Por organizar", "Unsorted", "circle-help", "#94A3B8"],
];

export const categories = (withFiles: boolean): Category[] =>
  BUILTIN.map(([id, namePt, nameEn, icon, color], i) => ({
    id,
    parentId: id.includes(".") ? id.slice(0, id.lastIndexOf(".")) : null,
    namePt,
    nameEn,
    customName: null,
    icon,
    color,
    builtin: true,
    fileCount: withFiles ? (i * 37) % 180 : 0,
    totalSize: withFiles ? ((i * 37) % 180) * 4_100_000 : 0,
  }));

const EXT: [string, string, string][] = [
  ["pdf", "application/pdf", "documents"],
  ["docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "documents"],
  ["xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "documents.spreadsheets"],
  ["png", "image/png", "images"],
  ["jpg", "image/jpeg", "images"],
  ["cr3", "image/x-raw", "images.photos"],
  ["mp4", "video/mp4", "videos"],
  ["mp3", "audio/mpeg", "audio"],
  ["zip", "application/zip", "archives"],
  ["dmg", "application/x-apple-diskimage", "installers"],
  ["ts", "text/x-source", "projects.code"],
];

export const extensions = (withFiles: boolean): ExtensionInfo[] =>
  EXT.map(([extension, mime, categoryId], i) => ({
    extension,
    mime,
    categoryId,
    defaultCategoryId: categoryId,
    overridden: false,
    ignored: false,
    protected: false,
    localContent: i < 3,
    aiAllowed: true,
    fileCount: withFiles ? 240 - i * 19 : 0,
    totalSize: withFiles ? (240 - i * 19) * 2_300_000 : 0,
    ruleCount: 0,
  }));

const profile = (
  id: string,
  name: string,
  entries: ProtectionProfile["entries"] = [],
  protectedCategories: string[] = [],
): ProtectionProfile => ({
  id,
  name,
  builtin: true,
  entries,
  protectedCategories,
  aiExcluded: false,
});
export const profiles = (): ProtectionProfile[] => [
  profile("default", "Padrão"),
  profile("developer", "Programador", [
    { kind: "folder", value: "node_modules" },
    { kind: "extension", value: "sqlite" },
  ]),
  profile("student", "Estudante"),
  profile("photographer", "Fotógrafo", [{ kind: "extension", value: "lrcat" }]),
  profile("professional", "Profissional", [], ["documents.contracts"]),
];
