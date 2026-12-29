"use client";

import { useDemoState } from "@/hooks/use-demo-state";
import { readRequests, type BookingRequestRecord } from "./booking-request";
import { openRequest, readBudgetChanges, type BudgetChangeRecord, type GovernanceOutcome } from "./budget-change";
import { readClosures, readKickoffs, type ClosureRecord, type KickoffRecord } from "./lifecycle-model";
import { readPlanChanges, type PlanChange } from "./plan-edits";
import { readRaidChanges, type RaidChange } from "./risk-model";
import { readBenefits, readReports, type BenefitRecord, type ReportRecord } from "./status-report-form";

// Demo only: project lifecycle writes are kept in sessionStorage until ppm-api exposes
// POST /projects/{id}/kickoff and POST /projects/{code}/closure-requests.

export function useKickoffs() {
  const { value: kickoffs, save } = useDemoState<KickoffRecord[]>("project-kickoff", "projects.read", readKickoffs);

  function start(record: KickoffRecord): boolean {
    if (!kickoffs || kickoffs.some((k) => k.projectId === record.projectId)) return false;
    return save([record, ...kickoffs]);
  }

  return { kickoffs, start };
}

export function useClosureRequests() {
  const { value: closures, save } = useDemoState<ClosureRecord[]>("project-closure", "projects.read", readClosures);

  // One open request per project; the Portfolio Manager decides it in Budget Changes. A returned
  // (rejected) request is replaced by the new one. returned = codes whose last request was rejected.
  function request(record: ClosureRecord, returned: string[] = []): boolean {
    if (!closures || closures.some((c) => c.code === record.code && !returned.includes(c.code))) return false;
    return save([record, ...closures.filter((c) => c.code !== record.code)]);
  }

  return { closures, request };
}

// Demo only: status reports and benefit actuals (POST /projects/{code}/status-reports, PATCH /benefits/{id}).
export function useStatusReports() {
  const { value: reports, save } = useDemoState<ReportRecord[]>("project-reports", "projects.read", readReports);

  // One report per project and week: publishing replaces that week's draft; a published report is final.
  function saveReport(record: ReportRecord): boolean {
    if (!reports) return false;
    const same = (r: ReportRecord) => r.code === record.code && r.week === record.week;
    if (reports.some((r) => same(r) && r.status === "PUBLISHED")) return false;
    return save([record, ...reports.filter((r) => !same(r))]);
  }

  return { reports, saveReport };
}

export function useBenefitActuals() {
  const { value: benefits, save } = useDemoState<BenefitRecord[]>("project-benefits", "projects.read", readBenefits);

  function saveActual(record: BenefitRecord): boolean {
    if (!benefits) return false;
    return save([record, ...benefits.filter((b) => !(b.code === record.code && b.benefitId === record.benefitId))]);
  }

  return { benefits, saveActual };
}

// Demo only: RAID changes per project (POST /projects/{code}/raid, PATCH /raid/{id}).
export function useRaidChanges() {
  const { value: changesByProject, save } = useDemoState<Record<string, RaidChange[]>>("project-raid", "projects.read", readRaidChanges);

  function add(code: string, change: RaidChange): boolean {
    if (!changesByProject) return false;
    return save({ ...changesByProject, [code]: [change, ...(changesByProject[code] ?? [])] });
  }

  return { changesByProject, add };
}

export function usePlanChanges() {
  const { value: changesByProject, save } = useDemoState<Record<string, PlanChange[]>>("project-plan", "projects.read", readPlanChanges);

  function add(code: string, change: PlanChange): boolean {
    if (!changesByProject) return false;
    return save({ ...changesByProject, [code]: [change, ...(changesByProject[code] ?? [])] });
  }

  return { changesByProject, add };
}

export function useBookingRequests() {
  const { value: requests, save } = useDemoState<BookingRequestRecord[]>("project-booking-requests", "projects.read", readRequests);

  function request(record: BookingRequestRecord): boolean {
    if (!requests) return false;
    return save([record, ...requests]);
  }

  return { requests, request };
}

// Demo only: budget change requests (POST /projects/{code}/budget-changes).
export function useBudgetChangeRequests() {
  const { value: requests, save } = useDemoState<BudgetChangeRecord[]>("project-budget-changes", "projects.read", readBudgetChanges);

  function request(record: BudgetChangeRecord, outcomes: Record<string, GovernanceOutcome>): boolean {
    if (!requests || openRequest(requests, outcomes, record.code)) return false;
    return save([record, ...requests]);
  }

  return { requests, request };
}
