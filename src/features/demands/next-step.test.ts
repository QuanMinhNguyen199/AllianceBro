import { describe, expect, it } from "vitest";
import type { SavedDraft } from "@/features/business-cases/model";
import { emptyPlan } from "@/features/business-cases/plan";
import { submission } from "@/features/approvals/demo";
import type { InboxRow, Status } from "./model";
import { attentionRows, nextStep } from "./next-step";

const day = 86_400_000;
const now = Date.UTC(2026, 11, 29);
const row = (code: string, status: Status): InboxRow =>
  ({ code, status, name: code, owner: "Ethan Cole", portfolio: "Claims", currency: "EUR", created: now - 30 * day, revision: 1 });
const saved = (item: InboxRow, change: Partial<SavedDraft> = {}): SavedDraft =>
  ({ ...submission(item), code: item.code, created: item.created, ...change });
const waiting = (item: InboxRow, days: number) => saved(item, { submitted: true, submittedAt: now - days * day });

describe("next step of a demand", () => {
  it("lists the wizard steps a draft still needs", () => {
    expect(nextStep(row("A", "Draft"), undefined, now)).toEqual({
      kind: "draft", total: 6, missing: ["projects", "resources", "operational-cost", "benefits", "simulation"],
    });
  });

  it("reports a missing budget rate under the simulation step", () => {
    const item = row("A", "Draft");
    const draft = saved(item);
    expect(nextStep(item, draft, now)).toEqual({ kind: "ready" });
    expect(nextStep(item, { ...draft, form: { ...draft.form, currency: "XXX" } }, now)).toMatchObject({ missing: ["simulation"] });
  });

  it("counts waiting and overdue days separately", () => {
    const item = row("A", "InReview");
    expect(nextStep(item, waiting(item, 2), now)).toEqual({ kind: "review", stage: "architecture", waitingDays: 2, overdueDays: undefined, tone: "muted" });
    expect(nextStep(item, waiting(item, 10), now)).toMatchObject({ waitingDays: 10, overdueDays: 7, tone: "danger" });
    expect(nextStep(item, undefined, now)).toBeUndefined();
  });

  it("names the gate and the reason of a returned case", () => {
    const item = row("A", "Returned");
    const draft = saved(item, {
      submitted: true, plan: { ...emptyPlan, skipArchitecture: true },
      ownerDecision: { result: "returned", at: now, reviewer: "B", comment: "Fix scope" },
    });
    expect(nextStep(item, draft, now)).toEqual({ kind: "returned", stage: "businessOwner", comment: "Fix scope" });
    expect(nextStep(item, undefined, now)).toEqual({ kind: "returned", stage: undefined, comment: undefined });
  });

  it("has nothing to add for closed cases", () => {
    for (const status of ["Validated", "Rejected", "Selected"] as const) expect(nextStep(row("A", status), undefined, now)).toBeUndefined();
  });

  it("orders returned, longest overdue, then ready drafts and leaves the rest out", () => {
    const rows = [row("ready", "Draft"), row("late", "InReview"), row("draft", "Draft"), row("later", "InReview"), row("onTime", "InReview"), row("returned", "Returned"), row("done", "Validated")];
    const drafts = new Map([saved(rows[0]), waiting(rows[1], 5), waiting(rows[3], 9), waiting(rows[4], 1)].map((item) => [item.code, item]));
    expect(attentionRows(rows, drafts, now).map((item) => item.code)).toEqual(["returned", "later", "late", "ready"]);
  });
});
