"use client";

import { useDemoState } from "@/hooks/use-demo-state";
import { readDecisions, readReleases, type DecisionRecord, type ReleaseRecord } from "./decisions";
import { readImports, type ImportRecord } from "./people-import";

// Demo only: Resource Manager decisions are kept in sessionStorage until ppm-api exposes
// POST /resources/bookings/{id}/decision.

export function useBookingDecisions() {
  const { value: decisions, save } = useDemoState<DecisionRecord[]>("resource-decisions", "resources.read", readDecisions);

  // One decision per request.
  function decide(record: DecisionRecord): boolean {
    if (!decisions || decisions.some((d) => d.requestId === record.requestId)) return false;
    return save([record, ...decisions]);
  }

  return { decisions, decide };
}

export function useReleases() {
  const { value: releases, save } = useDemoState<ReleaseRecord[]>("resource-releases", "resources.read", readReleases);

  function release(record: ReleaseRecord): boolean {
    if (!releases || releases.some((r) => r.person === record.person && r.projectCode === record.projectCode)) return false;
    return save([record, ...releases]);
  }

  return { releases, release };
}

// Demo only: people imports are recorded in sessionStorage until ppm-api exposes the import endpoints.
export function useImports() {
  const { value: imports, save } = useDemoState<ImportRecord[]>("resource-imports", "resources.import", readImports);

  function record(entry: ImportRecord): boolean {
    if (!imports) return false;
    return save([entry, ...imports]);
  }

  return { imports, record };
}
