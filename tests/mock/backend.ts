import { emit } from "@tauri-apps/api/event";
import { mockIPC, mockWindows } from "@tauri-apps/api/mocks";
import type * as T from "@/types/ipc";
import { ago, emptyState, HOME, location, plan, session, task, type MockState } from "./state";
import { spaceSample } from "./space";

/** Every argument name the commands use; each handler reads only its own. */
interface Args {
  id: string;
  ids: string[] | null;
  enabled: boolean;
  paused: boolean;
  settings: T.Settings;
  layout: T.WidgetLayout[] | null;
  kind: T.LocationKind;
  patch: Partial<T.Location>;
  profile: T.ProtectionProfile;
  input: unknown;
  locationId: string;
  planId: string;
  itemId: number;
  scanId: string;
  categoryId: string;
  operationId: string;
  filter: unknown;
  path: string | null;
  query: string;
  limit: number;
  offset: number;
  from: string;
  to: string;
  target: string;
  level: string | null;
  faults: T.DevFaults;
}
type Handler = (args: Args) => unknown;
export interface Call {
  cmd: string;
  args: Record<string, unknown>;
}
export interface MockBackend {
  state: MockState;
  calls: Call[];
  /** Arguments of every call to one command. */
  callsTo: (cmd: string) => Record<string, unknown>[];
  /** Replaces one command, for example to make it fail. */
  override: (cmd: string, handler: Handler) => void;
  emit: <K extends keyof T.Events>(event: K, payload: T.Events[K]) => Promise<void>;
}

export const fail = (code: string) => () => Promise.reject({ code, message: code } satisfies T.AppError);

const page = <R>(items: R[], { offset = 0, limit = 100 }: { offset?: number; limit?: number }): T.Page<R> => ({
  items: items.slice(offset, offset + limit),
  total: items.length,
});
const day = (n: number) => ago(60 * 24 * n).slice(0, 10);

/** In-memory backend behind the real `invoke` and `listen`, so production code runs unchanged. */
export function installBackend(state: MockState = emptyState()): MockBackend {
  const calls: Call[] = [];
  const overrides = new Map<string, Handler>();
  let ids = 0;
  const id = (p: string) => `${p}-${++ids}`;
  const send: MockBackend["emit"] = (event, payload) => emit(event, payload);
  const changed = (...entities: T.Events["data:changed"]["entity"][]) =>
    entities.forEach((entity) => void send("data:changed", { entity }));
  const find = <R extends { id: string }>(list: R[], wanted: string): R => {
    const hit = list.find((x) => x.id === wanted);
    if (!hit) throw { code: "not_found", message: wanted };
    return hit;
  };
  const bySize = (key: (f: T.FileEntry) => string) => {
    const map = new Map<string, { size: number; count: number }>();
    for (const f of state.files) {
      const e = map.get(key(f)) ?? { size: 0, count: 0 };
      map.set(key(f), { size: e.size + f.size, count: e.count + 1 });
    }
    return [...map].sort((a, b) => b[1].size - a[1].size);
  };
  const byCategory = () => bySize((f) => f.categoryId).map(([categoryId, v]) => ({ categoryId, ...v }));
  const byExtension = () => bySize((f) => f.extension).map(([extension, v]) => ({ extension, ...v }));
  const indexedSize = () => state.files.reduce((n, f) => n + f.size, 0);
  const volumes: T.VolumeInfo[] = [{ mountPoint: "/", total: 494_000_000_000, available: 118_000_000_000 }];
  const aiStatus = (): T.AiStatus => {
    const { enabled } = state.boot.settings.ai;
    const today = state.usage.at(-1)?.requests ?? 0;
    return {
      hasKey: state.hasKey,
      enabled,
      state: !enabled ? "disabled" : state.hasKey ? "ready" : "noKey",
      lastError: null,
      today,
      month: state.usage.reduce((n, d) => n + d.requests, 0),
      minute: 0,
      cacheEntries: state.usage.length * 3,
    };
  };
  const finish = (kind: T.TaskKind, locationId: string | null, resultId: string | null) => {
    const t = task({
      id: id("task"),
      kind,
      locationId,
      state: "completed",
      stage: "done",
      processed: 12,
      total: 12,
      etaMs: null,
      canPause: false,
      canCancel: false,
      resultId,
      finishedAt: ago(0),
    });
    state.tasks.push(t);
    void send("task:update", t);
    return t.id;
  };
  const organize = (locationId: string) => {
    const l = find(state.locations, locationId);
    const s = session(id("s"), { locationId, locationName: l.name, startedAt: ago(0), finishedAt: ago(0) });
    state.sessions.unshift(s);
    changed("sessions");
    return finish("organize", locationId, s.id);
  };
  const undo = (ops: T.Operation[], sessionId: string): T.UndoOutcome => {
    const done = ops.filter((o) => o.state === "completed");
    for (const o of done) o.state = "reverted";
    const s = state.sessions.find((x) => x.id === sessionId);
    if (s) Object.assign(s, { undoable: 0, state: "reverted" });
    changed("sessions");
    return { reverted: done.length || (s?.moved ?? 0), skipped: [], sessionId: id("s") };
  };
  const setBackupFolder = (path: string, custom: boolean): T.BackupFolder => {
    state.backupFolder = { path, custom, available: true };
    changed("backups");
    return state.backupFolder;
  };
  const addLocation = (kind: T.LocationKind, name: string) => {
    const l = location(
      id("loc"),
      name,
      {
        desktop: "monitor",
        downloads: "download",
        documents: "file-text",
        pictures: "image",
        movies: "film",
        custom: "folder",
      }[kind],
      kind,
    );
    state.locations.push(l);
    changed("locations");
    return l;
  };
  const clear: Record<string, () => void> = {
    history: () => ((state.sessions = []), (state.operations = [])),
    index: () => ((state.files = []), (state.duplicates = [])),
    logs: () => (state.logs = []),
    factory: () => Object.assign(state, emptyState()),
  };

  const handlers: Record<string, Handler> = {
    bootstrap: () => state.boot,
    update_settings: ({ settings }) => {
      const next = structuredClone(settings);
      // Level 3 needs the native confirmation; refusing it keeps the previous level.
      const before = state.boot.settings.ai.privacyLevel;
      if (next.ai.privacyLevel === 3 && before !== 3 && !state.confirmFullContent) next.ai.privacyLevel = before;
      next.ai.fullContentAcknowledged = next.ai.privacyLevel === 3;
      state.boot = { ...state.boot, settings: next };
      return next;
    },
    set_autostart: ({ enabled }) => ((state.boot = { ...state.boot, autostart: enabled }), enabled),
    dashboard: (): T.Dashboard => ({
      hasData: state.files.length > 0,
      analyzedFiles: state.files.length,
      organizedFiles: state.sessions.reduce((n, s) => n + s.moved, 0),
      monitoredLocations: state.locations.filter((l) => !["off", "manual"].includes(l.settings.watch.mode)).length,
      totalLocations: state.locations.length,
      reclaimable: state.duplicates.reduce((n, g) => n + g.reclaimable, 0),
      duplicateGroups: state.duplicates.length,
      oldFiles: state.files.length ? 61 : 0,
      oldFilesSize: state.files.length ? 9_100_000_000 : 0,
      largeFiles: state.files.length ? 12 : 0,
      largeFilesSize: state.files.length ? 22_000_000_000 : 0,
      indexedSize: indexedSize(),
      lastSession: state.sessions[0] ?? null,
      nextRun: state.locations.flatMap((l) => (l.nextRunAt ? [{ locationId: l.id, at: l.nextRunAt }] : []))[0] ?? null,
      recentOperations: state.operations.slice(0, 6),
      recoveryPending: state.recovery.length,
      byCategory: byCategory(),
      byExtension: byExtension(),
      activity: state.sessions.length
        ? Array.from({ length: 40 }, (_, i) => ({
            day: day(39 - i),
            moved: (i * 13) % 31,
            local: (i * 13) % 27,
            ai: i % 5,
          }))
        : [],
      volumes,
      ai: aiStatus(),
      monitoringPaused: state.boot.monitoringPaused,
    }),
    get_layout: () => state.layout,
    save_layout: ({ layout }) => void (state.layout = layout),

    list_locations: () => state.locations,
    standard_locations: (): T.StandardLocation[] =>
      state.standard.map((kind) => ({
        kind,
        path: `${HOME}/${kind[0]!.toUpperCase()}${kind.slice(1)}`,
        exists: true,
        added: state.locations.some((l) => l.kind === kind),
      })),
    add_standard_location: ({ kind }) => addLocation(kind, `${kind[0]!.toUpperCase()}${kind.slice(1)}`),
    pick_location: () => addLocation("custom", "Projetos"),
    add_dropped_location: () => addLocation("custom", "Dropped"),
    update_location: ({ id: which, patch }) => {
      const next = { ...find(state.locations, which), ...(patch as Partial<T.Location>) };
      state.locations = state.locations.map((l) => (l.id === which ? next : l));
      changed("locations");
      return next;
    },
    remove_location: ({ id: which }) => {
      state.locations = state.locations.filter((l) => l.id !== which);
      changed("locations");
    },
    list_destinations: () => state.destinations,
    pick_destination: () => null,
    authorize_system_destination: ({ kind }) => {
      const d: T.AuthorizedDestination = {
        id: id("d"),
        path: `${HOME}/${kind}`,
        label: kind,
        kind: kind as T.AuthorizedDestination["kind"],
        exists: true,
        unconfirmed: false,
      };
      state.destinations.push(d);
      return d;
    },
    remove_destination: ({ id: which }) => void (state.destinations = state.destinations.filter((d) => d.id !== which)),
    list_profiles: () => state.profiles,
    save_profile: ({ profile }) => {
      const p = { ...(profile as T.ProtectionProfile), builtin: false };
      if (!p.id) p.id = id("p");
      state.profiles = [...state.profiles.filter((x) => x.id !== p.id), p];
      changed("settings");
      return p;
    },
    delete_profile: ({ id: which }) => (
      (state.profiles = state.profiles.filter((p) => p.id !== which)),
      changed("settings")
    ),
    list_categories: () => state.categories,
    save_category: ({ input }) => {
      const i = input as { id: string | null; parentId: string | null; name: string; icon: string; color: string };
      const old = state.categories.find((c) => c.id === i.id);
      const next: T.Category = old
        ? { ...old, customName: i.name, icon: i.icon, color: i.color }
        : {
            id: id("c"),
            parentId: i.parentId,
            namePt: i.name,
            nameEn: i.name,
            customName: i.name,
            icon: i.icon,
            color: i.color,
            builtin: false,
            fileCount: 0,
            totalSize: 0,
          };
      state.categories = old ? state.categories.map((c) => (c.id === next.id ? next : c)) : [...state.categories, next];
      changed("categories");
      return next;
    },
    delete_category: ({ id: which }) => (
      (state.categories = state.categories.filter((c) => c.id !== which)),
      changed("categories")
    ),
    list_extensions: () => state.extensions,
    save_extension: () => changed("categories"),
    reset_extension: () => changed("categories"),

    list_rules: () => state.rules,
    save_rule: ({ input }) => {
      const i = input as T.RuleInput;
      const old = state.rules.find((r) => r.id === i.id);
      const next: T.Rule = {
        priority: state.rules.length + 1,
        createdAt: ago(0),
        lastRunAt: null,
        affectedCount: 0,
        ...old,
        ...i,
        id: i.id ?? id("r"),
      };
      state.rules = old ? state.rules.map((r) => (r.id === next.id ? next : r)) : [...state.rules, next];
      changed("rules");
      return next;
    },
    duplicate_rule: ({ id: which }) => {
      const r = { ...find(state.rules, which), id: id("r"), priority: state.rules.length + 1, enabled: false };
      state.rules = [...state.rules, r];
      changed("rules");
      return r;
    },
    delete_rule: ({ id: which }) => ((state.rules = state.rules.filter((r) => r.id !== which)), changed("rules")),
    reorder_rules: ({ ids: order }) => (
      (state.rules = state.rules.map((r) => ({ ...r, priority: (order as string[]).indexOf(r.id) + 1 }))),
      changed("rules")
    ),
    test_rule: (): T.RuleTestResult => ({
      matched: 3,
      total: state.files.length,
      sample: state.files.slice(0, 3).map(({ name, path }) => ({ name, path })),
    }),
    rule_conflicts: () => state.conflicts,
    export_rules: () => true,
    import_rules: () => null,

    organize_location: ({ locationId }) => organize(locationId),
    simulate_location: ({ locationId }) => {
      const p = plan(id("plan"), locationId);
      state.plans.push(p);
      return finish("simulate", locationId, p.id);
    },
    get_plan: ({ id: which }) => find(state.plans, which),
    execute_plan: ({ id: which }) => organize(find(state.plans, which).locationId),
    override_plan_item: ({ planId, itemId, categoryId }) => {
      const p = find(state.plans, planId);
      const next: T.Plan = {
        ...p,
        items: p.items.map((x) =>
          x.id === itemId
            ? {
                ...x,
                categoryId,
                source: "manual",
                confidence: 1,
                unknown: false,
                lowConfidence: false,
                reason: { code: "manual", params: {} },
                destPath: `${HOME}/Downloads/${categoryId}/${x.name}`,
              }
            : x,
        ),
      };
      state.plans = state.plans.map((x) => (x.id === p.id ? next : x));
      return next;
    },
    reanalyze_unknown: ({ locationId }) => organize(locationId),
    index_locations: () => finish("index", null, null),
    find_duplicates: () => finish("duplicates", null, null),
    find_similar: () => {
      state.similarRun = ago(0);
      return finish("similar", null, null);
    },
    scan_space: () => {
      const sample = spaceSample();
      state.space = sample.overview;
      state.spaceLevels = sample.levels;
      const done = finish("space", null, sample.overview.scanId);
      changed("space");
      return done;
    },
    pick_space_folder: () => null,
    list_tasks: () => state.tasks,
    pause_task: ({ id: which }) => void send("task:update", { ...find(state.tasks, which), state: "paused" }),
    resume_task: ({ id: which }) => void send("task:update", { ...find(state.tasks, which), state: "running" }),
    cancel_task: ({ id: which }) => void send("task:update", { ...find(state.tasks, which), state: "cancelled" }),
    set_monitoring_paused: ({ paused }) => void (state.boot = { ...state.boot, monitoringPaused: paused }),

    list_sessions: (a) => page(state.sessions, a),
    list_operations: ({ filter }) => {
      const x = filter as T.OperationFilter;
      const list = state.operations.filter(
        (o) =>
          (!x.sessionId || o.sessionId === x.sessionId) &&
          (!x.state || o.state === x.state) &&
          (!x.categoryId || o.categoryId === x.categoryId) &&
          (!x.query || o.finalName.toLowerCase().includes(x.query.toLowerCase())),
      );
      return page(list, x);
    },
    undo_session: ({ id: which }) =>
      undo(
        state.operations.filter((o) => o.sessionId === which),
        which,
      ),
    undo_last: () => {
      const last = state.sessions.find((s) => s.undoable > 0);
      return last
        ? undo(
            state.operations.filter((o) => o.sessionId === last.id),
            last.id,
          )
        : { reverted: 0, skipped: [], sessionId: null };
    },
    undo_operation: ({ id: which }) => {
      const o = find(state.operations, which);
      o.state = "reverted";
      changed("sessions");
      return { reverted: 1, skipped: [], sessionId: id("s") };
    },
    export_history: () => true,
    recovery_items: () => state.recovery,
    resolve_recovery: ({ operationId }) => (
      (state.recovery = state.recovery.filter((r) => r.operation.id !== operationId)),
      changed("recovery")
    ),

    list_files: ({ filter }) => {
      const x = filter as T.FileFilter;
      const minAge = x.olderThanDays ? Date.now() - x.olderThanDays * 86_400_000 : Infinity;
      const list = state.files.filter(
        (e) =>
          (!x.locationId || e.locationId === x.locationId) &&
          (!x.categoryId || e.categoryId.startsWith(x.categoryId)) &&
          (!x.minSize || e.size >= x.minSize) &&
          (!x.query || e.name.toLowerCase().includes(x.query.toLowerCase())) &&
          (x.kind !== "archive" || e.extension === "zip") &&
          new Date(e.modifiedAt!).getTime() <= minAge,
      );
      if (x.sort === "size") list.sort((a, b) => (a.size - b.size) * (x.desc ? -1 : 1));
      return page(list, x);
    },
    storage_overview: (): T.StorageOverview => ({
      volumes,
      indexedSize: indexedSize(),
      indexedAllocated: indexedSize(),
      indexedFiles: state.files.length,
      byCategory: byCategory(),
      byExtension: byExtension(),
      byLocation: bySize((f) => f.locationId).map(([locationId, v]) => ({ locationId, ...v })),
      lastIndexedAt: state.files.length ? ago(180) : null,
    }),
    storage_children: ({ path }): T.StorageNode[] =>
      path === null
        ? state.locations
            .filter((l) => l.fileCount > 0)
            .map((l) => ({
              name: l.name,
              path: l.path,
              size: l.totalSize,
              allocated: l.totalSize,
              fileCount: l.fileCount,
              isDir: true,
            }))
        : ["Vídeos", "Projetos", "Imagens", "Documentos", "notas.txt"].map((name, i) => ({
            name,
            path: `${path!}/${name}`,
            size: 9e9 / (i + 1) ** 2,
            allocated: 9e9 / (i + 1) ** 2,
            fileCount: 90 - i * 17,
            isDir: i < 4,
          })),
    duplicate_summary: (): T.DuplicateSummary => ({
      groups: state.duplicates.length,
      files: state.duplicates.length * 2,
      reclaimable: state.duplicates.reduce((n, g) => n + g.reclaimable, 0),
      lastRunAt: state.duplicates.length ? ago(300) : null,
      skippedLarge: 0,
    }),
    duplicate_groups: (a) => page(state.duplicates, a),
    similar_summary: (): T.SimilarSummary => ({
      groups: state.similar.length,
      files: state.similar.reduce((n, g) => n + g.entries.length, 0),
      lastRunAt: state.similarRun,
    }),
    similar_groups: (a) => page(state.similar, a),
    space_overview: () => state.space,
    space_level: ({ id: which }) => state.spaceLevels[Number(which)] ?? fail("not_found")(),
    space_reveal: () => undefined,
    space_trash: ({ ids: picked }): T.SpaceTrashOutcome => ({ moved: picked!.length, size: 1_000_000, failed: [] }),
    preview_file: ({ path }): T.Preview => ({
      kind: "text",
      name: path!.split("/").pop()!,
      path: path!,
      size: 184_000,
      mime: "text/plain",
      createdAt: ago(9000),
      modifiedAt: ago(8000),
      text: "FlowDesk",
      truncated: false,
      dataUrl: null,
      metadata: {},
    }),
    archive_info: ({ path }): T.ArchiveInfo => ({
      path: path!,
      format: "zip",
      supported: true,
      encrypted: false,
      entryCount: 2,
      uncompressedSize: 9000,
      entries: [
        { name: "index.html", size: 5000, isDir: false },
        { name: "app.js", size: 4000, isDir: false },
      ],
      truncated: false,
    }),
    extract_archive: ({ path }) => path!.replace(/\.zip$/, ""),
    search: ({ query, limit }): T.SearchHit[] =>
      state.files
        .filter((x) => x.name.toLowerCase().includes(query.toLowerCase()))
        .slice(0, limit)
        .map((file) => ({ type: "file", file, score: 1 })),
    search_history: () => state.searchHistory,
    clear_search_history: () => void (state.searchHistory = []),

    list_notifications: (a) => ({
      ...page(state.notifications, a),
      unread: state.notifications.filter((n) => !n.read).length,
    }),
    mark_notifications_read: ({ ids: which }) => {
      state.notifications = state.notifications.map((n) =>
        which === null || (which as string[]).includes(n.id) ? { ...n, read: true } : n,
      );
      changed("notifications");
    },
    clear_notifications: () => ((state.notifications = []), changed("notifications")),

    ai_status: aiStatus,
    ai_usage: () => state.usage,
    set_ai_key: () => ((state.hasKey = true), changed("ai")),
    delete_ai_key: () => ((state.hasKey = false), changed("ai")),
    test_ai: (): T.AiModel[] => [
      { id: "gemini-3.5-flash-lite", displayName: "Gemini Flash-Lite Latest" },
      { id: "gemini-flash-latest", displayName: "Gemini Flash Latest" },
    ],
    clear_ai_cache: () => 72,

    create_report: ({ from, to }): T.Report => {
      const r: T.Report = {
        id: id("rep"),
        from,
        to,
        createdAt: ago(0),
        sessionIds: [],
        locations: [],
        analyzed: 0,
        moved: 0,
        skipped: 0,
        errors: 0,
        conflicts: 0,
        categories: [],
        duplicateGroups: 0,
        aiRequests: 0,
        durationMs: 0,
        sessions: [],
      };
      state.reports.unshift(r);
      return r;
    },
    list_reports: () => state.reports,
    delete_report: ({ id: which }) => (
      (state.reports = state.reports.filter((r) => r.id !== which)),
      changed("reports")
    ),
    export_report: () => true,
    list_backups: () => state.backups,
    create_backup: (): T.BackupInfo => {
      const b: T.BackupInfo = {
        id: id("b"),
        path: `${HOME}/b.db`,
        createdAt: ago(0),
        size: 1_000_000,
        valid: true,
        schemaVersion: 2,
        automatic: false,
        otherMac: false,
      };
      state.backups.unshift(b);
      return b;
    },
    delete_backup: ({ id: which }) => void (state.backups = state.backups.filter((b) => b.id !== which)),
    backup_folder: () => state.backupFolder,
    pick_backup_folder: () => setBackupFolder("/Volumes/Backup/FlowDesk Backups", true),
    reset_backup_folder: () => setBackupFolder(`${HOME}/backups`, false),
    reveal_backup: () => undefined,
    export_config: () => true,
    preview_import: (): T.ImportPreview => ({
      token: "token",
      formatVersion: 1,
      rules: 2,
      categories: 1,
      profiles: 0,
      locations: 0,
      hasSettings: true,
      newLocations: ["~/Projetos/Arquivo"],
      keptLocations: ["~/Downloads"],
      newDestinations: ["/Volumes/Arquivo"],
      warnings: [],
    }),
    clear_data: ({ target }) => clear[target]?.(),

    diagnostics: (): T.Diagnostics => ({
      version: state.boot.version,
      os: state.boot.os,
      arch: state.boot.arch,
      dbPath: `${HOME}/Library/Application Support/FlowDesk/flowdesk.db`,
      dbSize: 1_900_000,
      dbOk: true,
      schemaVersion: 2,
      journalMode: "wal",
      watcherActive: state.locations.length > 0,
      watchedLocations: state.locations.length ? 1 : 0,
      ai: aiStatus(),
      locations: state.locations.map((l) => ({ id: l.id, name: l.name, status: l.status, detail: null })),
      runningTasks: 0,
      recentErrors: [],
      diskAvailable: volumes[0]!.available,
      lastBackupAt: state.backups[0]?.createdAt ?? null,
      onBattery: false,
    }),
    check_database: () => true,
    read_logs: ({ level }) => {
      const order = ["trace", "debug", "info", "warn", "error"];
      return state.logs.filter((l) => order.indexOf(l.level.toLowerCase()) >= order.indexOf(level ?? "trace"));
    },
    export_diagnostics: () => true,
    update_status: () => ({ configured: false, currentVersion: state.boot.version }),
    dev_create_sandbox: () => addLocation("custom", "Demo 1"),
    dev_get_faults: () => state.faults,
    dev_set_faults: ({ faults }) => void (state.faults = faults),
  };

  mockWindows("main");
  mockIPC(
    async (cmd, payload) => {
      const args = (payload ?? {}) as Args & Record<string, unknown>;
      calls.push({ cmd, args });
      const result = await (overrides.get(cmd) ?? handlers[cmd])?.(args);
      // The real bridge serialises, so callers never share objects with the backend.
      return result === undefined ? null : structuredClone(result);
    },
    { shouldMockEvents: true },
  );
  return {
    state,
    calls,
    callsTo: (cmd) => calls.filter((c) => c.cmd === cmd).map((c) => c.args),
    override: (cmd, handler) => void overrides.set(cmd, handler),
    emit: send,
  };
}
