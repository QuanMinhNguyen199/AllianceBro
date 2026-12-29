"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";
import { createRevision, recordDecision, recordOwnerDecision, recordFinanceDecision, recordBoardDecision, type BoardDecision, type OwnerDecision, type Assessment } from "@/features/approvals/workflow";
import { gates } from "@/features/approvals/review-queue";
import { architectureDemo } from "@/features/approvals/architecture-demo";
import { financeDemo } from "@/features/approvals/finance-demo";
import { submission } from "@/features/approvals/demo";
import { latestRows, type Demand, type InboxRow } from "@/features/demands/model";
import { readyToSubmit, type Plan } from "./plan";
import { canEdit, mergeDrafts, missingFields, readDrafts, type IntakeData, type SavedDraft } from "./model";

export function useCases(initial: Demand[] | null) {
  const { data: me } = useMe();
  const client = useQueryClient();
  const key = "ppm:demo:intake:v1:" + me?.user.id;
  const enabled = !!initial && can(me, "demand.read");
  const { data: stored, refetch } = useQuery({
    queryKey: [key],
    enabled,
    staleTime: Infinity,
    queryFn: () => {
      try {
        return readDrafts(sessionStorage.getItem(key));
      } catch {
        return [];
      }
    },
  });

  const demo = enabled && stored ? financeDemo(architectureDemo(initial, stored), stored) : null;
  const drafts = demo?.drafts;
  const rows = demo ? mergeDrafts(demo.demands, demo.drafts) : null;
  const current = (code: string) => drafts?.find((item) => item.code === code);

  function persist(value: SavedDraft) {
    if (!stored || !enabled || !can(me, "business-case.read") || stored !== client.getQueryData([key])) return;
    const updated = [value, ...stored.filter((entry) => entry.code !== value.code)];
    try {
      sessionStorage.setItem(key, JSON.stringify(updated));
    } catch {
      return;
    }
    client.setQueryData([key], updated);
    return value.code;
  }

  function decide(code: string, revision: number, input: Assessment) {
    if (!rows || !me || !can(me, gates.architecture.permission)) return;
    const row = latestRows(rows).find((item) => item.code === code && item.revision === revision);
    if (!row) return;
    const draft = current(code);
    const result = recordDecision(row, submission(row, draft), {
      ...input, reviewer: me.user.name, at: Date.now(),
    }, draft?.history ?? []);
    if (result) return persist(result);
  }

  function decideGate(gate: "owner" | "finance", code: string, revision: number, result: OwnerDecision["result"], comment: string) {
    if (!rows || !me || !can(me, gates[gate].permission)) return;
    const row = latestRows(rows).find((item) => item.code === code && item.revision === revision);
    const saved = current(code);
    if (!row || !saved) return;
    const record = gate === "finance" ? recordFinanceDecision : recordOwnerDecision;
    const next = record(row, saved, { result, comment, reviewer: me.user.name, at: Date.now() });
    if (next) return persist(next);
  }

  function decideBoard(code: string, revision: number, result: BoardDecision["result"], comment: string) {
    if (!rows || !me || !can(me, gates.board.permission)) return;
    const row = latestRows(rows).find((item) => item.code === code && item.revision === revision);
    const saved = current(code);
    if (!row || !saved) return;
    const next = recordBoardDecision(row, saved, { result, comment, reviewer: me.user.name, at: Date.now() });
    if (next) return persist(next);
  }

  function revise(code: string, revision: number) {
    if (!rows || !can(me, "demand.create")) return;
    const row = latestRows(rows).find((item) => item.code === code && item.revision === revision);
    const saved = current(code);
    const next = row && saved && createRevision(row, saved);
    if (next) return persist(next);
  }

  function save(form: IntakeData, plan: Plan, row?: InboxRow, submitted = false) {
    if (submitted && !readyToSubmit(form, plan)) return;
    if (!enabled || !drafts || !canEdit(row, can(me, "demand.create")) || missingFields(form).length) return;
    const code = row?.code ?? "DM-LOCAL-" + crypto.randomUUID();
    const saved = current(code);
    if (saved?.submitted || (saved?.revision && saved.revision !== row?.revision)) return;
    return persist({
      code, created: row?.created ?? Date.now(), form, plan, submitted,
      revision: row?.revision ?? 1, history: saved?.history,
      submittedAt: submitted ? Date.now() : undefined,
    });
  }

  return { rows, drafts, save, decide, decideGate, decideBoard, revise, refetch };
}
