// Contrato IPC entre o frontend e o backend Rust. Espelha src-tauri/core/src/domain.
export interface AppError { code: string; message: string }

export type Theme = "system" | "light" | "dark";
export type DateGrouping = "none" | "year" | "month";
export type BatteryBehavior = "normal" | "reduce" | "pause";
export interface Settings {
  general: { language: "auto" | "pt-PT" | "en"; closeBehavior: "background" | "quit"; onboardingDone: boolean; searchHistory: boolean };
  appearance: {
    theme: Theme; accent: string; glass: number /* 0-100 opacidade do vidro */; blur: number /* 0-40 px */; transparency: boolean;
    animations: boolean; reducedMotion: boolean; highContrast: boolean; density: "comfortable" | "compact"; sidebar: "expanded" | "icons" | "hidden";
  };
  organization: {
    maxDepth: number; minFilesForSubfolder: number; dateGrouping: DateGrouping; confidenceThreshold: number /* 0-1 */;
    unknownBehavior: "move" | "leave"; contentAnalysis: boolean;
  };
  ai: {
    enabled: boolean; model: string; privacyLevel: 0 | 1 | 2 | 3; fullContentAcknowledged: boolean; dailyLimit: number; monthlyLimit: number;
    perMinuteLimit: number; timeoutSecs: number; maxFilesPerRequest: number; maxExcerptBytes: number; confidenceThreshold: number;
    excludedExtensions: string[]; excludedCategories: string[];
  };
  performance: { maxConcurrentTasks: number; onBattery: BatteryBehavior; maxHashSizeMb: number };
  notifications: { native: boolean; quietEnabled: boolean; quietStart: string; quietEnd: string; disabledKinds: string[]; maxNativePerHour: number };
  data: { backupFrequency: "off" | "daily" | "weekly"; backupRetention: number; reportIncludePaths: boolean; logLevel: "trace" | "debug" | "info" | "warn" | "error"; logRetentionDays: number };
}

export interface Bootstrap { settings: Settings; version: string; os: string; arch: string; systemLocale: string; devMode: boolean; autostart: boolean; monitoringPaused: boolean }

export type LocationKind = "desktop" | "downloads" | "documents" | "pictures" | "movies" | "custom";
export type LocationStatus = "ok" | "missing" | "denied" | "protected";
export interface Exclusion { kind: "folder" | "file" | "extension" | "pattern" | "regex"; value: string }
export interface WatchSettings {
  mode: "off" | "manual" | "instant" | "interval" | "daily" | "custom";
  intervalMinutes: number; times: string[] /* HH:MM */; weekdays: number[] /* 0=domingo */; stabilitySecs: number; maxFilesPerRun: number; pauseOnBattery: boolean;
}
export interface LocationSettings {
  destinationMode: "internal" | "distributed" | "central" | "custom";
  centralDestinationId: string | null;
  customDestinations: { categoryId: string; destinationId: string }[];
  scanDepth: number /* 1 = só ficheiros soltos */; profileId: string; dateGrouping: DateGrouping | null; aiAllowed: boolean; notifications: boolean;
  exclusions: Exclusion[]; watch: WatchSettings;
}
export interface Location {
  id: string; name: string; path: string; icon: string; kind: LocationKind; enabled: boolean; favorite: boolean;
  status: LocationStatus; statusDetail: string | null; fileCount: number; totalSize: number; lastScanAt: string | null; lastOrganizedAt: string | null;
  nextRunAt: string | null; overlaps: string[]; settings: LocationSettings;
}
export interface StandardLocation { kind: LocationKind; path: string; exists: boolean; added: boolean }
export interface AuthorizedDestination { id: string; path: string; label: string; kind: "documents" | "pictures" | "movies" | "music" | "custom"; exists: boolean; unconfirmed: boolean /* veio de um backup */ }
export interface ProtectionProfile { id: string; name: string; builtin: boolean; entries: Exclusion[]; protectedCategories: string[]; aiExcluded: boolean }

export interface Category { id: string; parentId: string | null; namePt: string; nameEn: string; customName: string | null; icon: string; color: string; builtin: boolean; fileCount: number; totalSize: number }
export interface ExtensionInfo { extension: string; mime: string | null; categoryId: string; defaultCategoryId: string; overridden: boolean; ignored: boolean; protected: boolean; localContent: boolean; aiAllowed: boolean; fileCount: number; totalSize: number; ruleCount: number }

export type RuleField = "extension" | "name" | "mime" | "category" | "subcategory" | "size" | "createdAt" | "modifiedAt" | "ageDays" | "path" | "metadata" | "confidence";
export type RuleOp = "equals" | "notEquals" | "contains" | "startsWith" | "endsWith" | "matches" | "gt" | "lt";
export type RuleCondition =
  | { type: "condition"; field: RuleField; op: RuleOp; value: string }
  | { type: "group"; match: "all" | "any"; conditions: RuleCondition[] };
export type RuleAction =
  | { type: "moveToCategory"; categoryId: string }
  | { type: "moveToFolder"; destinationId: string; subfolder: string }
  | { type: "groupByDate"; by: "year" | "month" }
  | { type: "ignore" } | { type: "excludeAi" } | { type: "protect" }
  | { type: "assignCategory"; categoryId: string };
export interface RuleInput { id: string | null; name: string; description: string; enabled: boolean; locationIds: string[] /* vazio = todas */; match: "all" | "any"; conditions: RuleCondition[]; actions: RuleAction[] }
export interface Rule extends Omit<RuleInput, "id"> { id: string; priority: number; createdAt: string; lastRunAt: string | null; affectedCount: number }
export interface RuleConflict { ruleA: string; ruleB: string; fileCount: number; sample: string[] }
export interface RuleTestResult { matched: number; total: number; sample: { name: string; path: string }[] }

export type TaskKind = "scan" | "organize" | "simulate" | "duplicates" | "similar" | "space" | "storage" | "index" | "aiClassify" | "backup" | "recovery" | "export";
export type TaskState = "queued" | "running" | "paused" | "completed" | "cancelled" | "failed" | "recoveryRequired";
export interface Task {
  id: string; kind: TaskKind; state: TaskState; locationId: string | null; stage: string /* chave i18n: tasks.stage.<stage> */; processed: number; total: number | null;
  startedAt: string | null; finishedAt: string | null; elapsedMs: number; etaMs: number | null; errorCount: number; error: AppError | null; canPause: boolean; canCancel: boolean;
  resultId: string | null /* id de sessão ou plano */;
}

export type ClassSource = "rule" | "extension" | "signature" | "name" | "metadata" | "content" | "ai" | "manual" | "fallback";
export interface Reason { code: string /* i18n: reasons.<code> */; params: Record<string, string> }
export interface PlanItem {
  id: number; sourcePath: string; name: string; size: number; status: "move" | "skipped" | "protected" | "organized";
  destPath: string | null; categoryId: string | null; confidence: number | null; source: ClassSource | null; reason: Reason; ruleId: string | null;
  renamed: boolean; lowConfidence: boolean; unknown: boolean;
}
export interface Plan {
  id: string; locationId: string; createdAt: string; items: PlanItem[]; foldersToCreate: string[];
  summary: { total: number; toMove: number; protected: number; skipped: number; organized: number; unknown: number; lowConfidence: number; conflicts: number; bytes: number };
  aiRequests: number /* pedidos Gemini usados nesta simulação */; aiCandidates: number; estimatedMs: number | null;
}

export type OpState = "planned" | "pending" | "moving" | "verifying" | "completed" | "failed" | "cancelled" | "recoveryRequired" | "reverted";
export interface Session {
  id: string; kind: "manual" | "automatic" | "plan" | "undo"; locationId: string | null; locationName: string; startedAt: string; finishedAt: string | null;
  state: "running" | "completed" | "partial" | "cancelled" | "failed" | "recoveryRequired" | "reverted"; analyzed: number; moved: number; skipped: number; errors: number; durationMs: number;
  rulesVersion: string; undoable: number;
}
export interface Operation {
  id: string; sessionId: string; sourcePath: string; destPath: string; originalName: string; finalName: string; size: number; hash: string | null; categoryId: string | null;
  confidence: number | null; source: ClassSource | null; ruleId: string | null; createdAt: string; state: OpState; error: AppError | null; revertsOpId: string | null;
}
export interface OperationFilter { sessionId?: string; query?: string; state?: OpState; categoryId?: string; sort?: "date" | "name" | "size"; desc?: boolean; offset: number; limit: number }
export interface Page<T> { items: T[]; total: number }
export interface UndoOutcome { reverted: number; skipped: { operationId: string; name: string; error: AppError }[]; sessionId: string | null }
export interface RecoveryItem { operation: Operation; sourceExists: boolean; destExists: boolean; tempExists: boolean; identical: boolean | null; actions: ("finish" | "keepBoth" | "dismiss")[] }

export interface FileEntry {
  id: number; locationId: string; path: string; name: string; extension: string; kind: "file" | "package" | "project"; size: number; allocated: number;
  createdAt: string | null; modifiedAt: string | null; accessedAt: string | null; categoryId: string; protected: boolean; protectedReason: string | null;
}
export interface FileFilter { locationId?: string; categoryId?: string; extension?: string; minSize?: number; maxSize?: number; olderThanDays?: number; newerThanDays?: number; dateField?: "created" | "modified" | "accessed"; query?: string; kind?: "file" | "archive"; sort?: "size" | "name" | "created" | "modified" | "accessed"; desc?: boolean; offset: number; limit: number }

export interface VolumeInfo { mountPoint: string; total: number; available: number }
export interface StorageNode { name: string; path: string; size: number; allocated: number; fileCount: number; isDir: boolean }
export interface StorageOverview {
  volumes: VolumeInfo[]; indexedSize: number; indexedAllocated: number; indexedFiles: number; byCategory: { categoryId: string; size: number; count: number }[];
  byExtension: { extension: string; size: number; count: number }[]; byLocation: { locationId: string; size: number; count: number }[]; lastIndexedAt: string | null;
}

export interface DuplicateEntry { path: string; name: string; locationId: string; createdAt: string | null; modifiedAt: string | null; hardLink: boolean }
export interface DuplicateGroup { id: string; size: number; hash: string; reclaimable: number; entries: DuplicateEntry[] }
export interface DuplicateSummary { groups: number; files: number; reclaimable: number; lastRunAt: string | null; skippedLarge: number }

export interface ArchiveInfo { path: string; format: string; supported: boolean; encrypted: boolean; entryCount: number; uncompressedSize: number; entries: { name: string; size: number; isDir: boolean }[]; truncated: boolean }

export interface Notification { id: string; kind: string; severity: "info" | "success" | "warning" | "error"; titleKey: string; params: Record<string, string>; locationId: string | null; route: string | null; read: boolean; count: number; createdAt: string }

export interface AiStatus { hasKey: boolean; enabled: boolean; state: "disabled" | "noKey" | "ready" | "limited" | "circuitOpen" | "error"; lastError: AppError | null; today: number; month: number; minute: number; cacheEntries: number }
export interface AiUsageDay { day: string; requests: number; files: number; failures: number; inputTokens: number; outputTokens: number }
export interface AiModel { id: string; displayName: string }

export interface Report {
  id: string; from: string; to: string; createdAt: string; sessionIds: string[]; locations: string[]; analyzed: number; moved: number; skipped: number; errors: number; conflicts: number;
  categories: { categoryId: string; count: number }[]; duplicateGroups: number; aiRequests: number; durationMs: number; sessions: Session[];
}

export interface BackupInfo { id: string; path: string; createdAt: string; size: number; valid: boolean; schemaVersion: number; automatic: boolean; otherMac: boolean }
export interface ImportPreview { token: string; formatVersion: number; rules: number; categories: number; profiles: number; locations: number; hasSettings: boolean; newLocations: string[]; keptLocations: string[]; newDestinations: string[]; warnings: string[] }

export interface Diagnostics {
  version: string; os: string; arch: string; dbPath: string; dbSize: number; dbOk: boolean; schemaVersion: number; journalMode: string; watcherActive: boolean; watchedLocations: number;
  ai: AiStatus; locations: { id: string; name: string; status: LocationStatus; detail: string | null }[]; runningTasks: number; recentErrors: LogLine[]; diskAvailable: number | null; lastBackupAt: string | null; onBattery: boolean | null;
}
export interface LogLine { timestamp: string; level: string; target: string; message: string }

export interface Dashboard {
  hasData: boolean; analyzedFiles: number; organizedFiles: number; monitoredLocations: number; totalLocations: number; reclaimable: number; duplicateGroups: number; oldFiles: number; oldFilesSize: number;
  largeFiles: number; largeFilesSize: number; indexedSize: number; lastSession: Session | null; nextRun: { locationId: string; at: string } | null; recentOperations: Operation[]; recoveryPending: number;
  byCategory: { categoryId: string; size: number; count: number }[]; byExtension: { extension: string; size: number; count: number }[]; activity: { day: string; moved: number; local: number; ai: number }[] /* últimos 90 dias, só dias com dados */;
  volumes: VolumeInfo[]; ai: AiStatus; monitoringPaused: boolean;
}
export interface WidgetLayout { id: string; size: "s" | "m" | "l"; visible: boolean }

/** `score` só existe quando o conteúdo foi comparado. */
export interface SimilarEntry { path: string; name: string; locationId: string; size: number; modifiedAt: string | null; score: number | null }
export interface SimilarGroup { id: string; kind: "image" | "text" | "name"; score: number | null; entries: SimilarEntry[] }
export interface SimilarSummary { groups: number; files: number; lastRunAt: string | null }

/** `blocked` indica porque é que o item não pode ir para o Lixo a partir do FlowDesk. */
export type SpaceBlock = "rest" | "flowdesk" | "system" | "hidden" | "package" | "trash";
export interface SpaceItem { id: number; name: string; path: string; kind: "file" | "folder" | "rest"; size: number; files: number; modifiedAt: string | null; blocked: SpaceBlock | null }
export interface SpaceTile { id: number | null; name: string; size: number; kind: "file" | "folder" | "rest"; group: string; children: SpaceTile[] }
export interface SpaceLevel { id: number; path: string; size: number; files: number; crumbs: { id: number; name: string }[]; items: SpaceItem[]; map: SpaceTile[] }
export interface SpaceSuggestion { kind: "caches" | "logs" | "developer" | "trash" | "dependencies" | "installers" | "oldLarge"; level: "safe" | "rebuild" | "review"; size: number; count: number; items: SpaceItem[] }
export interface SpaceOverview {
  scanId: string; rootPath: string; scannedAt: string; size: number; files: number; folders: number; unreadable: number; volume: VolumeInfo | null;
  types: { extension: string; group: string; size: number; count: number }[]; largest: SpaceItem[]; suggestions: SpaceSuggestion[];
}
export interface SpaceTrashOutcome { moved: number; size: number; failed: { name: string; error: AppError }[] }
export interface BackupFolder { path: string; custom: boolean; available: boolean }

export interface Preview { kind: "text" | "image" | "archive" | "none"; name: string; path: string; size: number; mime: string | null; createdAt: string | null; modifiedAt: string | null; text: string | null; truncated: boolean; dataUrl: string | null /* miniatura Quick Look */; metadata: Record<string, string> }
export type SearchHit =
  | { type: "file"; file: FileEntry; score: number }
  | { type: "location" | "rule" | "operation" | "category" | "extension" | "report"; id: string; title: string; subtitle: string; route: string; score: number };

export interface DevFaults { ai: "none" | "timeout" | "offline" | "rateLimited" | "invalidJson" | "malicious"; permissionDenied: boolean; interruptBeforeMove: boolean; interruptAfterMove: boolean }
export interface DroppedItem { index: number; name: string; path: string; isDir: boolean; insideLocationId: string | null }
export interface DropEvent { token: string; items: DroppedItem[] }

export interface Events {
  "task:update": Task;
  "data:changed": { entity: "locations" | "rules" | "categories" | "files" | "sessions" | "duplicates" | "space" | "notifications" | "ai" | "backups" | "settings" | "monitoring" | "recovery" | "reports" };
  "notification:new": Notification;
  "drop:hover": { active: boolean };
  "drop:paths": DropEvent;
  navigate: { route: string };
}
