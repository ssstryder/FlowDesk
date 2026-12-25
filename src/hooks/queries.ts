import { keepPreviousData, useInfiniteQuery, useQuery, type QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { api } from "@/services/api";
import type { Events, FileFilter, OperationFilter, Page } from "@/types/ipc";

const PAGE = 100;

export const useBootstrap = () => useQuery({ queryKey: ["bootstrap"], queryFn: api.bootstrap, staleTime: Infinity });
export const useDashboard = () => useQuery({ queryKey: ["dashboard"], queryFn: api.dashboard });
export const useLayoutQuery = () => useQuery({ queryKey: ["layout"], queryFn: api.getLayout, staleTime: Infinity });
export const useLocations = () => useQuery({ queryKey: ["locations"], queryFn: api.locations });
export const useStandardLocations = () => useQuery({ queryKey: ["standardLocations"], queryFn: api.standardLocations });
export const useDestinations = () => useQuery({ queryKey: ["destinations"], queryFn: api.destinations });
export const useProfiles = () => useQuery({ queryKey: ["profiles"], queryFn: api.profiles });
export const useCategoriesQuery = () => useQuery({ queryKey: ["categories"], queryFn: api.categories });
export const useExtensions = () => useQuery({ queryKey: ["extensions"], queryFn: api.extensions });
export const useRules = () => useQuery({ queryKey: ["rules"], queryFn: api.rules });
export const useRuleConflicts = () => useQuery({ queryKey: ["ruleConflicts"], queryFn: api.ruleConflicts });
export const usePlan = (id: string | null) =>
  useQuery({ queryKey: ["plan", id], queryFn: () => api.plan(id!), enabled: id !== null, staleTime: Infinity });
export const useRecovery = () => useQuery({ queryKey: ["recovery"], queryFn: api.recoveryItems });
export const useStorage = () => useQuery({ queryKey: ["storage"], queryFn: api.storage });
export const useStorageChildren = (path: string | null) =>
  useQuery({
    queryKey: ["storageChildren", path],
    queryFn: () => api.storageChildren(path),
    placeholderData: keepPreviousData,
  });
export const useDuplicateSummary = () =>
  useQuery({ queryKey: ["duplicates", "summary"], queryFn: api.duplicateSummary });
export const useSimilarSummary = () => useQuery({ queryKey: ["similar", "summary"], queryFn: api.similarSummary });
export const useSpace = () => useQuery({ queryKey: ["space", "overview"], queryFn: api.spaceOverview });
export const useSpaceLevel = (scanId: string, id: number) =>
  useQuery({
    queryKey: ["space", "level", scanId, id],
    queryFn: () => api.spaceLevel(scanId, id),
    placeholderData: keepPreviousData,
  });
export const useNotifications = (limit = 100) =>
  useQuery({ queryKey: ["notifications", limit], queryFn: () => api.notifications(0, limit) });
export const useAiStatus = () => useQuery({ queryKey: ["ai", "status"], queryFn: api.aiStatus });
export const useAiUsage = (days: number) =>
  useQuery({ queryKey: ["ai", "usage", days], queryFn: () => api.aiUsage(days) });
export const useReports = () => useQuery({ queryKey: ["reports"], queryFn: api.reports });
export const useBackups = () => useQuery({ queryKey: ["backups"], queryFn: api.backups });
export const useBackupFolder = () => useQuery({ queryKey: ["backups", "folder"], queryFn: api.backupFolder });
export const useDiagnostics = () => useQuery({ queryKey: ["diagnostics"], queryFn: api.diagnostics });
export const useSearch = (query: string, limit: number) =>
  useQuery({
    queryKey: ["search", query, limit],
    queryFn: () => api.search(query, limit),
    enabled: query.trim().length > 0,
    placeholderData: keepPreviousData,
  });

/** Loads pages on demand and exposes them as one flat list. */
function usePaged<T>(
  key: readonly unknown[],
  fetchPage: (offset: number, limit: number) => Promise<Page<T>>,
  size = PAGE,
) {
  const query = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam }) => fetchPage(pageParam, size),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.items.length, 0);
      return last.items.length > 0 && loaded < last.total ? loaded : undefined;
    },
    placeholderData: keepPreviousData,
  });
  const items = query.data?.pages.flatMap((p) => p.items);
  return {
    items,
    total: query.data?.pages[0]?.total ?? 0,
    isPending: query.isPending,
    error: query.error,
    refetch: query.refetch,
    hasMore: query.hasNextPage,
    /** A later page failed. Loading stops until the user retries. */
    moreError: query.isFetchNextPageError ? query.error : null,
    retryMore: () => void query.fetchNextPage(),
    loadingMore: query.isFetchingNextPage,
    loadMore: () => {
      // Asking during a refetch would cancel it.
      if (query.hasNextPage && !query.isFetching && !query.isFetchNextPageError) void query.fetchNextPage();
    },
  };
}
export type Paged<T> = ReturnType<typeof usePaged<T>>;

export const useFiles = (filter: Omit<FileFilter, "offset" | "limit">) =>
  usePaged(["files", filter], (offset, limit) => api.files({ ...filter, offset, limit }));
export const useOperations = (filter: Omit<OperationFilter, "offset" | "limit">) =>
  usePaged(["operations", filter], (offset, limit) => api.operations({ ...filter, offset, limit }));
export const useSessions = () => usePaged(["sessions"], api.sessions, 200);
/** One session by id. The backend only lists them, so older pages load until it appears. */
export function useSession(id: string | null) {
  const list = useSessions();
  const session = list.items?.find((s) => s.id === id);
  const searching = id !== null && !session && (list.items === undefined || list.hasMore);
  useEffect(() => {
    if (searching) list.loadMore();
  });
  return { session, searching, list };
}
export const useDuplicateGroups = () => usePaged(["duplicates", "groups"], api.duplicateGroups, 50);
export const useSimilarGroups = () => usePaged(["similar", "groups"], api.similarGroups, 50);

type Entity = Events["data:changed"]["entity"];
const AFFECTED: Record<Entity, string[]> = {
  locations: [
    "locations",
    "standardLocations",
    "destinations",
    "dashboard",
    "storage",
    "storageChildren",
    "diagnostics",
  ],
  rules: ["rules", "ruleConflicts", "extensions"],
  categories: ["categories", "extensions", "storage", "dashboard"],
  files: ["files", "storage", "storageChildren", "dashboard", "extensions", "categories", "locations", "search"],
  sessions: ["sessions", "operations", "dashboard", "locations"],
  duplicates: ["duplicates", "similar", "dashboard"],
  space: ["space"],
  notifications: ["notifications"],
  ai: ["ai", "dashboard", "diagnostics"],
  backups: ["backups", "diagnostics"],
  settings: ["bootstrap", "profiles", "destinations", "layout"],
  monitoring: ["bootstrap", "dashboard", "locations", "diagnostics"],
  recovery: ["recovery", "dashboard"],
  reports: ["reports"],
};

export function invalidateEntity(qc: QueryClient, entity: Entity, skip: string[] = []) {
  for (const key of AFFECTED[entity] ?? []) {
    if (!skip.includes(key)) void qc.invalidateQueries({ queryKey: [key] });
  }
}
