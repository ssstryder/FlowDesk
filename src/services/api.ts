import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type * as T from "../types/ipc";

const call = <R>(cmd: string, args?: Record<string, unknown>) => invoke<R>(cmd, args);

/** Única porta de entrada para o backend. Os diálogos de ficheiros são abertos pelo Rust; o frontend nunca escolhe caminhos livres. */
export const api = {
  bootstrap: () => call<T.Bootstrap>("bootstrap"),
  updateSettings: (settings: T.Settings) => call<T.Settings>("update_settings", { settings }),
  setAutostart: (enabled: boolean) => call<boolean>("set_autostart", { enabled }),
  dashboard: () => call<T.Dashboard>("dashboard"),
  getLayout: () => call<T.WidgetLayout[] | null>("get_layout"),
  saveLayout: (layout: T.WidgetLayout[] | null) => call<void>("save_layout", { layout }),

  locations: () => call<T.Location[]>("list_locations"),
  standardLocations: () => call<T.StandardLocation[]>("standard_locations"),
  addStandardLocation: (kind: T.LocationKind) => call<T.Location>("add_standard_location", { kind }),
  /** Abre o seletor nativo; null se cancelado. */
  pickLocation: () => call<T.Location | null>("pick_location"),
  addDroppedLocation: (token: string, index: number) => call<T.Location>("add_dropped_location", { token, index }),
  updateLocation: (id: string, patch: { name?: string; icon?: string; enabled?: boolean; favorite?: boolean; settings?: T.LocationSettings }) => call<T.Location>("update_location", { id, patch }),
  removeLocation: (id: string) => call<void>("remove_location", { id }),
  destinations: () => call<T.AuthorizedDestination[]>("list_destinations"),
  pickDestination: () => call<T.AuthorizedDestination | null>("pick_destination"),
  authorizeSystemDestination: (kind: "documents" | "pictures" | "movies" | "music") => call<T.AuthorizedDestination>("authorize_system_destination", { kind }),
  removeDestination: (id: string) => call<void>("remove_destination", { id }),
  openPrivacySettings: () => call<void>("open_privacy_settings"),

  profiles: () => call<T.ProtectionProfile[]>("list_profiles"),
  saveProfile: (profile: T.ProtectionProfile) => call<T.ProtectionProfile>("save_profile", { profile }),
  deleteProfile: (id: string) => call<void>("delete_profile", { id }),

  categories: () => call<T.Category[]>("list_categories"),
  saveCategory: (input: { id: string | null; parentId: string | null; name: string; icon: string; color: string }) => call<T.Category>("save_category", { input }),
  deleteCategory: (id: string) => call<void>("delete_category", { id }),
  extensions: () => call<T.ExtensionInfo[]>("list_extensions"),
  saveExtension: (input: { extension: string; categoryId: string; ignored: boolean; protected: boolean; localContent: boolean; aiAllowed: boolean }) => call<void>("save_extension", { input }),
  resetExtension: (extension: string | null) => call<void>("reset_extension", { extension }),

  rules: () => call<T.Rule[]>("list_rules"),
  saveRule: (input: T.RuleInput) => call<T.Rule>("save_rule", { input }),
  duplicateRule: (id: string) => call<T.Rule>("duplicate_rule", { id }),
  deleteRule: (id: string) => call<void>("delete_rule", { id }),
  reorderRules: (ids: string[]) => call<void>("reorder_rules", { ids }),
  testRule: (input: T.RuleInput) => call<T.RuleTestResult>("test_rule", { input }),
  ruleConflicts: () => call<T.RuleConflict[]>("rule_conflicts"),
  exportRules: () => call<boolean>("export_rules"),
  importRules: () => call<number | null>("import_rules"),

  /** Devolvem o id da tarefa; o progresso chega por `task:update`. */
  organize: (locationId: string) => call<string>("organize_location", { locationId }),
  simulate: (locationId: string) => call<string>("simulate_location", { locationId }),
  plan: (id: string) => call<T.Plan>("get_plan", { id }),
  executePlan: (id: string) => call<string>("execute_plan", { id }),
  /** Classificação manual: aplica a categoria a um item do plano e atualiza o destino. */
  overridePlanItem: (planId: string, itemId: number, categoryId: string) => call<T.Plan>("override_plan_item", { planId, itemId, categoryId }),
  /** Reanalisa a pasta "Por organizar" da localização. */
  reanalyzeUnknown: (locationId: string) => call<string>("reanalyze_unknown", { locationId }),
  indexLocations: () => call<string>("index_locations"),
  findDuplicates: () => call<string>("find_duplicates"),
  findSimilar: () => call<string>("find_similar"),
  scanSpace: (target: "home" | "disk") => call<string>("scan_space", { target }),
  /** Abre o seletor nativo; `null` se o utilizador cancelar. */
  pickSpaceFolder: () => call<string | null>("pick_space_folder"),
  tasks: () => call<T.Task[]>("list_tasks"),
  pauseTask: (id: string) => call<void>("pause_task", { id }),
  resumeTask: (id: string) => call<void>("resume_task", { id }),
  cancelTask: (id: string) => call<void>("cancel_task", { id }),
  setMonitoringPaused: (paused: boolean) => call<void>("set_monitoring_paused", { paused }),

  sessions: (offset: number, limit: number) => call<T.Page<T.Session>>("list_sessions", { offset, limit }),
  operations: (filter: T.OperationFilter) => call<T.Page<T.Operation>>("list_operations", { filter }),
  undoSession: (id: string) => call<T.UndoOutcome>("undo_session", { id }),
  undoLast: () => call<T.UndoOutcome>("undo_last"),
  undoOperation: (id: string) => call<T.UndoOutcome>("undo_operation", { id }),
  exportHistory: (format: "csv" | "json") => call<boolean>("export_history", { format }),
  recoveryItems: () => call<T.RecoveryItem[]>("recovery_items"),
  resolveRecovery: (operationId: string, action: "finish" | "keepBoth" | "dismiss") => call<void>("resolve_recovery", { operationId, action }),

  files: (filter: T.FileFilter) => call<T.Page<T.FileEntry>>("list_files", { filter }),
  storage: () => call<T.StorageOverview>("storage_overview"),
  storageChildren: (path: string | null) => call<T.StorageNode[]>("storage_children", { path }),
  duplicateSummary: () => call<T.DuplicateSummary>("duplicate_summary"),
  duplicateGroups: (offset: number, limit: number) => call<T.Page<T.DuplicateGroup>>("duplicate_groups", { offset, limit }),
  similarSummary: () => call<T.SimilarSummary>("similar_summary"),
  similarGroups: (offset: number, limit: number) => call<T.Page<T.SimilarGroup>>("similar_groups", { offset, limit }),
  spaceOverview: () => call<T.SpaceOverview | null>("space_overview"),
  spaceLevel: (scanId: string, id: number) => call<T.SpaceLevel>("space_level", { scanId, id }),
  spaceReveal: (scanId: string, id: number) => call<void>("space_reveal", { scanId, id }),
  /** Pede confirmação num diálogo nativo; `null` se o utilizador cancelar. */
  spaceTrash: (scanId: string, ids: number[]) => call<T.SpaceTrashOutcome | null>("space_trash", { scanId, ids }),
  openFile: (path: string) => call<void>("open_file", { path }),
  revealFile: (path: string) => call<void>("reveal_file", { path }),
  quickLook: (path: string) => call<void>("quick_look", { path }),
  preview: (path: string) => call<T.Preview>("preview_file", { path }),
  excludeFile: (path: string) => call<void>("exclude_file", { path }),
  archiveInfo: (path: string) => call<T.ArchiveInfo>("archive_info", { path }),
  /** Extrai para uma pasta nova ao lado do arquivo; devolve o caminho criado. */
  extractArchive: (path: string) => call<string>("extract_archive", { path }),
  search: (query: string, limit: number) => call<T.SearchHit[]>("search", { query, limit }),
  searchHistory: () => call<string[]>("search_history"),
  clearSearchHistory: () => call<void>("clear_search_history"),

  notifications: (offset: number, limit: number) => call<T.Page<T.Notification> & { unread: number }>("list_notifications", { offset, limit }),
  markNotifications: (ids: string[] | null) => call<void>("mark_notifications_read", { ids }),
  clearNotifications: () => call<void>("clear_notifications"),

  aiStatus: () => call<T.AiStatus>("ai_status"),
  aiUsage: (days: number) => call<T.AiUsageDay[]>("ai_usage", { days }),
  setAiKey: (key: string) => call<void>("set_ai_key", { key }),
  deleteAiKey: () => call<void>("delete_ai_key"),
  testAi: () => call<T.AiModel[]>("test_ai"),
  clearAiCache: () => call<number>("clear_ai_cache"),

  createReport: (from: string, to: string) => call<T.Report>("create_report", { from, to }),
  reports: () => call<T.Report[]>("list_reports"),
  deleteReport: (id: string) => call<void>("delete_report", { id }),
  exportReport: (id: string, format: "csv" | "json" | "pdf", includePaths: boolean) => call<boolean>("export_report", { id, format, includePaths }),

  backups: () => call<T.BackupInfo[]>("list_backups"),
  createBackup: () => call<T.BackupInfo>("create_backup"),
  restoreBackup: (id: string) => call<void>("restore_backup", { id }),
  deleteBackup: (id: string) => call<void>("delete_backup", { id }),
  backupFolder: () => call<T.BackupFolder>("backup_folder"),
  pickBackupFolder: () => call<T.BackupFolder | null>("pick_backup_folder"),
  resetBackupFolder: () => call<T.BackupFolder>("reset_backup_folder"),
  revealBackup: (id: string) => call<void>("reveal_backup", { id }),
  exportConfig: () => call<boolean>("export_config"),
  previewImport: () => call<T.ImportPreview | null>("preview_import"),
  applyImport: (token: string) => call<void>("apply_import", { token }),
  clearData: (target: "cache" | "aiCache" | "index" | "logs" | "appearance" | "history" | "factory") => call<void>("clear_data", { target }),

  diagnostics: () => call<T.Diagnostics>("diagnostics"),
  checkDatabase: () => call<boolean>("check_database"),
  logs: (level: string | null, limit: number) => call<T.LogLine[]>("read_logs", { level, limit }),
  exportDiagnostics: () => call<boolean>("export_diagnostics"),
  updateStatus: () => call<{ configured: boolean; currentVersion: string }>("update_status"),

  /** Reinicia a aplicação com uma base de dados separada. */
  setDevMode: (enabled: boolean) => call<void>("set_dev_mode", { enabled }),
  devCreateSandbox: () => call<T.Location>("dev_create_sandbox"),
  devFaults: () => call<T.DevFaults>("dev_get_faults"),
  devSetFaults: (faults: T.DevFaults) => call<void>("dev_set_faults", { faults }),

  showMain: (route: string | null) => call<void>("show_main", { route }),
  quit: () => call<void>("quit_app"),
};

export const on = <K extends keyof T.Events>(event: K, cb: (payload: T.Events[K]) => void): Promise<UnlistenFn> => listen<T.Events[K]>(event, (e) => cb(e.payload));
