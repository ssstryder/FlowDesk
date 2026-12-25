import type * as T from "@/types/ipc";
import * as catalog from "./catalog";

export interface MockState {
  boot: T.Bootstrap;
  layout: T.WidgetLayout[] | null;
  hasKey: boolean;
  /** Answer to the native confirmation of level 3. */
  confirmFullContent?: boolean;
  locations: T.Location[];
  standard: T.LocationKind[];
  destinations: T.AuthorizedDestination[];
  profiles: T.ProtectionProfile[];
  categories: T.Category[];
  extensions: T.ExtensionInfo[];
  rules: T.Rule[];
  conflicts: T.RuleConflict[];
  plans: T.Plan[];
  tasks: T.Task[];
  sessions: T.Session[];
  operations: T.Operation[];
  recovery: T.RecoveryItem[];
  files: T.FileEntry[];
  duplicates: T.DuplicateGroup[];
  similar: T.SimilarGroup[];
  similarRun: string | null;
  space: T.SpaceOverview | null;
  spaceLevels: Record<number, T.SpaceLevel>;
  backupFolder: T.BackupFolder;
  notifications: T.Notification[];
  usage: T.AiUsageDay[];
  reports: T.Report[];
  backups: T.BackupInfo[];
  logs: T.LogLine[];
  searchHistory: string[];
  faults: T.DevFaults;
}

export const HOME = "/Users/demo";
const GB = 1_000_000_000;
export const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

export const settings = (): T.Settings => ({
  general: { language: "en", closeBehavior: "background", onboardingDone: true, searchHistory: false },
  appearance: {
    theme: "dark",
    accent: "#8B5CF6",
    glass: 62,
    blur: 24,
    transparency: true,
    animations: true,
    reducedMotion: false,
    highContrast: false,
    density: "comfortable",
    sidebar: "expanded",
  },
  organization: {
    maxDepth: 3,
    minFilesForSubfolder: 1,
    dateGrouping: "none",
    confidenceThreshold: 0.6,
    unknownBehavior: "move",
    contentAnalysis: true,
  },
  ai: {
    enabled: false,
    model: "gemini-3.5-flash-lite",
    privacyLevel: 1,
    fullContentAcknowledged: false,
    dailyLimit: 200,
    monthlyLimit: 3000,
    perMinuteLimit: 8,
    timeoutSecs: 30,
    maxFilesPerRequest: 15,
    maxExcerptBytes: 1500,
    confidenceThreshold: 0.7,
    excludedExtensions: [],
    excludedCategories: ["documents.contracts"],
  },
  performance: { maxConcurrentTasks: 2, onBattery: "reduce", maxHashSizeMb: 20480 },
  notifications: {
    native: true,
    quietEnabled: false,
    quietStart: "22:00",
    quietEnd: "08:00",
    disabledKinds: [],
    maxNativePerHour: 12,
  },
  data: {
    backupFrequency: "daily",
    backupRetention: 7,
    reportIncludePaths: false,
    logLevel: "info",
    logRetentionDays: 14,
  },
});

const watch = (mode: T.WatchSettings["mode"]): T.WatchSettings => ({
  mode,
  intervalMinutes: 60,
  times: ["18:00"],
  weekdays: [1, 2, 3, 4, 5],
  stabilitySecs: 10,
  maxFilesPerRun: 500,
  pauseOnBattery: false,
});

export const location = (
  id: string,
  name: string,
  icon: string,
  kind: T.LocationKind,
  over: Partial<T.Location> = {},
): T.Location => ({
  id,
  name,
  path: `${HOME}/${name}`,
  icon,
  kind,
  enabled: true,
  favorite: false,
  status: "ok",
  statusDetail: null,
  fileCount: 0,
  totalSize: 0,
  lastScanAt: null,
  lastOrganizedAt: null,
  nextRunAt: null,
  overlaps: [],
  settings: {
    destinationMode: "internal",
    centralDestinationId: null,
    customDestinations: [],
    scanDepth: 1,
    profileId: "default",
    dateGrouping: null,
    aiAllowed: true,
    notifications: true,
    exclusions: [],
    watch: watch("off"),
  },
  ...over,
});

/** A first launch after onboarding: no locations and no data. */
export const emptyState = (): MockState => ({
  boot: {
    settings: settings(),
    version: "0.1.0",
    os: "macOS 26.1",
    arch: "aarch64",
    systemLocale: "en-US",
    devMode: false,
    autostart: false,
    monitoringPaused: false,
  },
  layout: null,
  hasKey: false,
  locations: [],
  standard: ["desktop", "downloads", "documents", "pictures", "movies"],
  destinations: [],
  profiles: catalog.profiles(),
  categories: catalog.categories(false),
  extensions: catalog.extensions(false),
  rules: [],
  conflicts: [],
  plans: [],
  tasks: [],
  sessions: [],
  operations: [],
  recovery: [],
  files: [],
  duplicates: [],
  similar: [],
  similarRun: null,
  space: null,
  spaceLevels: {},
  backupFolder: { path: `${HOME}/backups`, custom: false, available: true },
  notifications: [],
  usage: [],
  reports: [],
  backups: [],
  logs: [],
  searchHistory: [],
  faults: { ai: "none", permissionDenied: false, interruptBeforeMove: false, interruptAfterMove: false },
});

const NAMES: [string, string, number][] = [
  ["Fatura EDP março.pdf", "documents.finance.invoices", 184_000],
  ["Relatório trimestral.docx", "documents.work", 1_240_000],
  ["Screenshot 2026-11-02 at 10.12.31.png", "images.screenshots", 2_410_000],
  ["IMG_2041.jpg", "images.photos", 5_900_000],
  ["Orçamento 2026.xlsx", "documents.spreadsheets", 88_000],
  ["Aula 4 - Estatística.pdf", "documents.university", 3_200_000],
  ["entrevista-final.mp4", "videos", 1_870_000_000],
  ["podcast-ep12.mp3", "audio", 64_000_000],
  ["Contrato arrendamento.pdf", "documents.contracts", 420_000],
  ["site-backup.zip", "archives", 742_000_000],
  ["Figma-126.dmg", "installers", 212_000_000],
  ["dados.xyz123", "unknown", 9_400],
];

export function plan(id = "plan1", locationId = "downloads"): T.Plan {
  const items = NAMES.map(([name, categoryId, size], i): T.PlanItem => {
    const kept = i === 8;
    return {
      id: i + 1,
      sourcePath: `${HOME}/Downloads/${name}`,
      name,
      size,
      status: kept ? "protected" : "move",
      destPath: kept ? null : `${HOME}/Downloads/${categoryId}/${name}`,
      categoryId,
      confidence: categoryId === "unknown" ? 0.2 : i === 1 ? 0.52 : 0.94,
      source: categoryId === "unknown" ? "fallback" : i % 3 === 0 ? "name" : "extension",
      reason: kept
        ? { code: "profile", params: { value: "documents.contracts" } }
        : categoryId === "unknown"
          ? { code: "unknown_type", params: {} }
          : i % 3 === 0
            ? { code: "name_pattern", params: { pattern: name.split(" ")[0]! } }
            : { code: "extension", params: { ext: name.split(".").pop()! } },
      ruleId: null,
      renamed: i === 3,
      lowConfidence: i === 1,
      unknown: categoryId === "unknown",
    };
  });
  const toMove = items.filter((x) => x.status === "move");
  return {
    id,
    locationId,
    createdAt: ago(1),
    items,
    foldersToCreate: [...new Set(toMove.map((x) => `${HOME}/Downloads/${x.categoryId}`))],
    summary: {
      total: items.length,
      toMove: toMove.length,
      protected: 1,
      skipped: 0,
      organized: 0,
      unknown: 1,
      lowConfidence: 1,
      conflicts: 1,
      bytes: toMove.reduce((n, x) => n + x.size, 0),
    },
    aiRequests: 0,
    aiCandidates: 1,
    estimatedMs: 2400,
  };
}

export const task = (over: Partial<T.Task> = {}): T.Task => ({
  id: "task1",
  kind: "organize",
  state: "running",
  locationId: "downloads",
  stage: "moving",
  processed: 128,
  total: 412,
  startedAt: ago(1),
  finishedAt: null,
  elapsedMs: 21_000,
  etaMs: 46_000,
  errorCount: 0,
  error: null,
  canPause: true,
  canCancel: true,
  resultId: null,
  ...over,
});

export const session = (id: string, over: Partial<T.Session> = {}): T.Session => ({
  id,
  kind: "manual",
  locationId: "downloads",
  locationName: "Downloads",
  startedAt: ago(180),
  finishedAt: ago(179),
  state: "completed",
  analyzed: 214,
  moved: 12,
  skipped: 9,
  errors: 0,
  durationMs: 8400,
  rulesVersion: "1",
  undoable: 12,
  ...over,
});

const operations = (): T.Operation[] =>
  Array.from({ length: 60 }, (_, i) => {
    const [name, categoryId, size] = NAMES[i % NAMES.length]!;
    return {
      id: `op${i}`,
      sessionId: i < 12 ? "s1" : i < 40 ? "s2" : "s3",
      sourcePath: `${HOME}/Downloads/${name}`,
      destPath: `${HOME}/Downloads/${categoryId.replaceAll(".", "/")}/${name}`,
      originalName: name,
      finalName: name,
      size,
      hash: "9f2c4d6e8a0b1c3d5e7f9a1b3c5d7e9f",
      categoryId,
      confidence: 0.94,
      source: "extension",
      ruleId: null,
      createdAt: ago(180 + i * 9),
      state: i === 5 ? "failed" : "completed",
      error: i === 5 ? { code: "file_in_use", message: "" } : null,
      revertsOpId: null,
    };
  });

const files = (): T.FileEntry[] =>
  Array.from({ length: 140 }, (_, i) => {
    const [name, categoryId, size] = NAMES[i % NAMES.length]!;
    const dot = name.lastIndexOf(".");
    const unique = i < NAMES.length ? name : `${name.slice(0, dot)} (${i})${name.slice(dot)}`;
    return {
      id: i + 1,
      locationId: i % 3 ? "downloads" : "desktop",
      path: `${HOME}/${i % 3 ? "Downloads" : "Desktop"}/${unique}`,
      name: unique,
      extension: name.slice(dot + 1),
      kind: "file",
      size: size + i * 1000,
      allocated: size + i * 1000,
      createdAt: ago(60 * 24 * (20 + i * 5)),
      modifiedAt: ago(60 * 24 * (10 + i * 5)),
      accessedAt: null,
      categoryId,
      protected: categoryId === "documents.contracts",
      protectedReason: categoryId === "documents.contracts" ? "profile" : null,
    };
  });

const note = (
  id: string,
  kind: string,
  severity: T.Notification["severity"],
  minutes: number,
  params: Record<string, string>,
  route: string | null,
): T.Notification => ({
  id,
  kind,
  severity,
  titleKey: `notifications.kinds.${kind}`,
  params,
  locationId: null,
  route,
  read: minutes > 300,
  count: 1,
  createdAt: ago(minutes),
});

export const rule = (id: string, name: string, priority: number, over: Partial<T.Rule> = {}): T.Rule => ({
  id,
  name,
  description: "",
  enabled: true,
  locationIds: [],
  match: "all",
  conditions: [
    { type: "condition", field: "extension", op: "equals", value: "pdf" },
    { type: "condition", field: "name", op: "contains", value: "fatura" },
  ],
  actions: [{ type: "moveToCategory", categoryId: "documents.finance.invoices" }],
  priority,
  createdAt: ago(9000),
  lastRunAt: ago(180),
  affectedCount: 18,
  ...over,
});

/** A Mac in regular use. Synthetic data, only for tests and visual checks. */
export function demoState(): MockState {
  const s = emptyState();
  const desktop = location("desktop", "Desktop", "monitor", "desktop", {
    fileCount: 143,
    totalSize: 3.4 * GB,
    lastScanAt: ago(200),
    lastOrganizedAt: ago(4000),
  });
  const downloads = location("downloads", "Downloads", "download", "downloads", {
    favorite: true,
    fileCount: 1284,
    totalSize: 41.2 * GB,
    lastScanAt: ago(180),
    lastOrganizedAt: ago(180),
    nextRunAt: new Date(Date.now() + 95 * 60_000).toISOString(),
  });
  downloads.settings.watch = watch("daily");
  const external = location("disk", "Clientes", "briefcase", "custom", {
    path: "/Volumes/Trabalho/Clientes",
    status: "missing",
  });
  const ops = operations();
  const interrupted: T.Operation = {
    ...ops[6]!,
    id: "opr",
    state: "recoveryRequired",
    error: { code: "interrupted", message: "" },
  };
  return {
    ...s,
    boot: { ...s.boot, settings: { ...s.boot.settings, ai: { ...s.boot.settings.ai, enabled: true } } },
    hasKey: true,
    locations: [desktop, downloads, external],
    destinations: [
      { id: "d1", path: `${HOME}/Documents`, label: "Documents", kind: "documents", exists: true, unconfirmed: false },
    ],
    categories: catalog.categories(true),
    extensions: catalog.extensions(true),
    rules: [
      rule("r1", "Faturas em PDF", 1),
      rule("r2", "Apontamentos da faculdade", 2, {
        match: "any",
        conditions: [
          { type: "condition", field: "name", op: "startsWith", value: "Aula" },
          {
            type: "group",
            match: "all",
            conditions: [
              { type: "condition", field: "extension", op: "equals", value: "pdf" },
              { type: "condition", field: "ageDays", op: "lt", value: "200" },
            ],
          },
        ],
        actions: [
          { type: "moveToCategory", categoryId: "documents.university" },
          { type: "groupByDate", by: "year" },
        ],
        affectedCount: 42,
      }),
      rule("r3", "Não mexer em contratos", 3, {
        enabled: false,
        conditions: [{ type: "condition", field: "category", op: "equals", value: "documents.contracts" }],
        actions: [{ type: "protect" }],
        affectedCount: 0,
        lastRunAt: null,
      }),
    ],
    conflicts: [{ ruleA: "r1", ruleB: "r2", fileCount: 3, sample: ["Aula 4 - fatura.pdf"] }],
    plans: [plan()],
    sessions: [
      session("s1"),
      session("s2", { kind: "automatic", startedAt: ago(1500), moved: 28, state: "partial", errors: 1, undoable: 27 }),
      session("s3", {
        kind: "plan",
        locationId: "desktop",
        locationName: "Desktop",
        startedAt: ago(4000),
        moved: 20,
        undoable: 0,
        state: "reverted",
      }),
    ],
    operations: ops,
    recovery: [
      {
        operation: interrupted,
        sourceExists: true,
        destExists: true,
        tempExists: false,
        identical: true,
        actions: ["finish", "keepBoth", "dismiss"],
      },
    ],
    files: files(),
    similar: [
      {
        id: "sim1",
        kind: "image",
        score: 0.94,
        entries: [
          {
            path: `${HOME}/Downloads/praia.jpg`,
            name: "praia.jpg",
            locationId: "downloads",
            size: 4_200_000,
            modifiedAt: ago(9000),
            score: null,
          },
          {
            path: `${HOME}/Desktop/praia-pequena.jpg`,
            name: "praia-pequena.jpg",
            locationId: "desktop",
            size: 380_000,
            modifiedAt: ago(8000),
            score: 0.94,
          },
        ],
      },
      {
        id: "sim2",
        kind: "name",
        score: null,
        entries: [
          {
            path: `${HOME}/Downloads/maquete.zip`,
            name: "maquete.zip",
            locationId: "downloads",
            size: 9_200_000,
            modifiedAt: ago(9000),
            score: null,
          },
          {
            path: `${HOME}/Downloads/maquete v2.zip`,
            name: "maquete v2.zip",
            locationId: "downloads",
            size: 8_800_000,
            modifiedAt: ago(8000),
            score: null,
          },
        ],
      },
    ],
    similarRun: ago(60),
    duplicates: Array.from({ length: 9 }, (_, i) => {
      const f = NAMES[i]!;
      return {
        id: `g${i}`,
        size: f[2],
        hash: `hash${i}`,
        reclaimable: f[2],
        entries: [0, 1].map((k) => ({
          path: `${HOME}/${k ? "Desktop" : "Downloads"}/${f[0]}`,
          name: f[0],
          locationId: k ? "desktop" : "downloads",
          createdAt: ago(9000 + k),
          modifiedAt: ago(8000 + k),
          hardLink: false,
        })),
      };
    }),
    notifications: [
      note("n1", "organize_done", "success", 180, { location: "Downloads", moved: "12" }, "/history"),
      note("n2", "recovery_needed", "error", 240, { count: "1" }, "/recovery"),
      note(
        "n3",
        "organize_partial",
        "warning",
        1500,
        { location: "Downloads", moved: "28", skipped: "4", errors: "1" },
        "/history",
      ),
      note("n4", "ai_limit", "warning", 2600, {}, "/ai"),
    ],
    usage: Array.from({ length: 24 }, (_, i) => ({
      day: ago(60 * 24 * (23 - i)).slice(0, 10),
      requests: (i * 7) % 23,
      files: ((i * 7) % 23) * 6,
      failures: i % 9 === 0 ? 1 : 0,
      inputTokens: 4000,
      outputTokens: 700,
    })),
    reports: [
      {
        id: "rep1",
        from: ago(60 * 24 * 7),
        to: ago(60),
        createdAt: ago(50),
        sessionIds: ["s1", "s2"],
        locations: ["Downloads"],
        analyzed: 428,
        moved: 40,
        skipped: 18,
        errors: 1,
        conflicts: 2,
        categories: [
          { categoryId: "documents.finance.invoices", count: 14 },
          { categoryId: "images.screenshots", count: 11 },
          { categoryId: "installers", count: 6 },
        ],
        duplicateGroups: 9,
        aiRequests: 31,
        durationMs: 21_000,
        sessions: [session("s1"), session("s2", { state: "partial", moved: 28 })],
      },
    ],
    backups: [
      {
        id: "b1",
        path: `${HOME}/Library/Application Support/FlowDesk/backups/b1.db`,
        createdAt: ago(600),
        size: 1_900_000,
        valid: true,
        schemaVersion: 2,
        automatic: true,
        otherMac: false,
      },
      {
        id: "b2",
        path: `${HOME}/Library/Application Support/FlowDesk/backups/b2.db`,
        createdAt: ago(9000),
        size: 1_700_000,
        valid: false,
        schemaVersion: 2,
        automatic: false,
        otherMac: false,
      },
    ],
    logs: [
      {
        timestamp: ago(180),
        level: "INFO",
        target: "flowdesk_core::organizer",
        message: "session finished moved=12 skipped=9",
      },
      { timestamp: ago(900), level: "WARN", target: "flowdesk_core::watcher", message: "location unavailable id=disk" },
      { timestamp: ago(1500), level: "ERROR", target: "flowdesk_core::mover", message: "move failed code=file_in_use" },
    ],
  };
}
