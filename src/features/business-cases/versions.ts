import { submission } from "@/features/approvals/demo";
import { reviewStatus } from "@/features/approvals/review-state";
import type { Snapshot } from "@/features/approvals/workflow";
import type { Demand, InboxRow, Status } from "@/features/demands/model";
import { emptyArchitecture } from "./architecture";
import { caseUrl, type steps } from "./model";

export type CaseVersion = { revision: number; status: Status; snapshot?: Snapshot };

export function caseVersions(row: InboxRow, source?: Demand, history: Snapshot[] = []): CaseVersion[] {
  const versions = new Map<number, CaseVersion>();
  versions.set(row.revision, { revision: row.revision, status: row.status });
  for (const snapshot of history) {
    const { revision } = snapshot;
    if (Number.isInteger(revision) && revision > 0 && revision < row.revision) {
      versions.set(revision, { revision, status: reviewStatus(snapshot), snapshot });
    }
  }

  // Demo V2 cases ship with a returned V1. Use the original fixture, never the edited draft.
  const first = source?.versions.find(v => v.revision === 1 && v.status === "Returned");
  if (source?.code === row.code && first && row.revision > 1 && !versions.has(1)) {
    const name = source.code === "DM-040" ? "TEST-E2E-2412" : source.name;
    const snapshot = submission({ ...source, ...first, name });
    snapshot.form.architecture = { ...emptyArchitecture, systems: name, hosting: "cloud" };
    versions.set(1, { ...first, snapshot });
  }
  return [...versions.values()].sort((a, b) => b.revision - a.revision);
}

type Query = Pick<URLSearchParams, "get">;

export function versionUrl(params: Query, code: string, step: typeof steps[number], target: CaseVersion, editable: boolean) {
  const from = params.get("from");
  if (target.status === "Draft" && editable && !from) return caseUrl(params, code, step);
  const [path, filters] = caseUrl(params, code).split("?");
  const query = new URLSearchParams(filters);
  query.set("version", String(target.revision));
  query.set("step", step);
  if (from && ["architecture", "owner", "finance", "board"].includes(from)) {
    query.set("from", from);
    query.set("fromVersion", params.get("fromVersion") ?? params.get("version") ?? String(target.revision));
  }
  return path + "?" + query;
}
