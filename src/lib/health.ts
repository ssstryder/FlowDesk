import type { Dashboard, Location } from "@/types/ipc";

export interface HealthIssue {
  id: "recovery" | "locationsMissing" | "locationsDenied" | "ai" | "lastSession" | "diskFull";
  params: Record<string, string | number>;
}

/** Plain checks on real state. No score is computed. */
export function healthIssues(d: Dashboard, locations: Location[]): HealthIssue[] {
  const issues: HealthIssue[] = [];
  const names = (status: Location["status"]) =>
    locations.filter((l) => l.enabled && l.status === status).map((l) => l.name);
  if (d.recoveryPending > 0)
    issues.push({ id: "recovery", params: { count: d.recoveryPending, n: d.recoveryPending } });
  const missing = names("missing");
  if (missing.length) issues.push({ id: "locationsMissing", params: { names: missing.join(", ") } });
  const denied = names("denied");
  if (denied.length) issues.push({ id: "locationsDenied", params: { names: denied.join(", ") } });
  if (d.ai.state === "error" || d.ai.state === "circuitOpen") issues.push({ id: "ai", params: {} });
  if (d.lastSession && (d.lastSession.state === "failed" || d.lastSession.state === "partial"))
    issues.push({ id: "lastSession", params: { name: d.lastSession.locationName } });
  if (d.volumes.some((v) => v.total > 0 && v.available / v.total < 0.05)) issues.push({ id: "diskFull", params: {} });
  return issues;
}
