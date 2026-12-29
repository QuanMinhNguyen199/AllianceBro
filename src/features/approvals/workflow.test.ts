import { approvalRoute } from "@/features/business-cases/demo";
import { describe, expect, it } from "vitest";
import { latestRows } from "@/features/demands/model";
import { buildDemoDemands } from "@/features/demands/demo";
import { mergeDrafts, readDrafts, type SavedDraft } from "@/features/business-cases/model";
import { reviewQueue } from "./review-queue";
import { submission } from "./demo";
import { pendingOwner, recordOwnerDecision, blankChecks, createRevision, criteria, invalidAssessment, pendingArchitecture, recordDecision, type Decision } from "./workflow";

const initial = buildDemoDemands();
const row = latestRows(initial).find((item) => item.status === "InReview")!;
const snapshot = submission(row);
const returned: Decision = { reviewer: "QA", at: Date.now(), result: "return", comment: "Review interfaces", checks: blankChecks() };
const current = (value: SavedDraft) => latestRows(mergeDrafts(initial, [value])).find((r) => r.code === row.code)!;

describe("Architecture review", () => {
  it("carries the nine architecture fields through review and isolates the returned version", () => {
    const architecture = {
      systems: "Claims", integrations: "API", personalData: "notSure", dataNote: "Masked",
      sourcing: "extendExisting", hosting: "hybrid", product: "Portal", security: "SSO", reuse: "Core",
    };
    const form = { ...snapshot.form, architecture };
    const [draft] = readDrafts(JSON.stringify([{ ...snapshot, form, code: row.code, created: row.created, submitted: true }]));
    const { waiting } = reviewQueue("architecture", mergeDrafts(initial, [draft]), [draft]);
    const request = waiting.find(item => item.code === row.code)!;
    expect(request.form.architecture).toEqual(architecture);
    const result = recordDecision(row, submission(row, draft), returned, [])!;
    const next = createRevision(current(result), result)!;
    expect(next.form.architecture).toEqual(architecture);
    next.form.architecture!.systems = "Other";
    const [restored] = readDrafts(JSON.stringify([next]));
    const { reviewed } = reviewQueue("architecture", mergeDrafts(initial, [restored]), [restored]);
    expect(restored.form.architecture?.systems).toBe("Other");
    expect(reviewed.find(item => item.code === row.code && item.revision === row.revision)?.form.architecture).toEqual(architecture);
  });

  it("keeps skipped submissions out of architecture after reload and rejects direct decisions", () => {
    const plan = { ...snapshot.plan, skipArchitecture: true };
    const [saved] = readDrafts(JSON.stringify([{ ...snapshot, plan, code: row.code, created: row.created, submitted: true }]));
    expect(approvalRoute(saved.plan!).map((s) => s.gate)).toEqual(["businessOwner", "finance", "board"]);
    expect(pendingArchitecture(row, saved)).toBe(false);
    expect(recordDecision(row, submission(row, saved), returned, [])).toBeUndefined();
    expect(pendingArchitecture(row)).toBe(true);
  });
  it("requires every check for an unconditional fit", () => {
    const checks = blankChecks();
    const fit = { ...returned, result: "fit" as const, checks, comment: "" };
    expect(invalidAssessment(fit)).toBe("checkAll");
    for (const key of criteria) checks[key].checked = true;
    const saved = recordDecision(row, snapshot, fit, [])!;
    expect(current(saved).status).toBe("InReview");
    expect(pendingArchitecture(current(saved), saved)).toBe(false);
    expect(createRevision(row, saved)).toBeUndefined();
    expect(recordDecision(row, submission(row, saved), returned, [])).toBeUndefined();
  });

  it("requires a comment and a note on each unchecked conditional item", () => {
    const conditional = { ...returned, checks: blankChecks(), result: "conditional" as const };
    expect(invalidAssessment({ ...conditional, comment: " " })).toBe("reasonRequired");
    expect(invalidAssessment(conditional)).toBe("missingNotes");
    for (const key of criteria) conditional.checks[key].note = "Follow up";
    expect(invalidAssessment(conditional)).toBeUndefined();
  });

  it("rejects missing return reasons, stale decisions and decisions on drafts", () => {
    expect(recordDecision(row, snapshot, { ...returned, comment: "  " }, [])).toBeUndefined();
    expect(recordDecision(row, { ...snapshot, revision: 99 }, returned, [])).toBeUndefined();
    expect(recordDecision({ ...row, status: "Draft" }, snapshot, returned, [])).toBeUndefined();
  });

  it("archives the returned version, copies all inputs and requires a new simulation", () => {
    const saved = recordDecision(row, snapshot, returned, [])!;
    expect(current(saved).status).toBe("Returned");
    expect(createRevision({ ...current(saved), revision: 9 }, saved)).toBeUndefined();
    const next = createRevision(current(saved), saved)!;
    expect(current(next)).toMatchObject({ revision: 2, status: "Draft" });
    expect(next.plan).toEqual({ ...snapshot.plan, simulated: false, lockedTotals: undefined, run: undefined });
    expect(next.plan?.projects).not.toBe(snapshot.plan.projects);
    expect(next.history?.[0]).toEqual({ ...snapshot, decision: returned });
    expect(createRevision(current(next), next)).toBeUndefined();
    const [restored] = readDrafts(JSON.stringify([{ ...next, submitted: true }]));
    expect(pendingArchitecture(current(restored), restored)).toBe(true);
    expect(restored.history?.[0].decision).toEqual(returned);
    const again = recordDecision(current(restored), submission(current(restored), restored), returned, restored.history!)!;
    const third = createRevision(current(again), again)!;
    expect(third.history?.map((entry) => entry.revision)).toEqual([1, 2]);
    expect(current(third).revision).toBe(3);
  });
});

describe("Owner approval", () => {
  const decision = { reviewer: "QA", result: "approved" as const, comment: "", at: Date.now() };
  const saved = { ...snapshot, code: row.code, created: row.created, submitted: true };
  it("requires a completed or skipped architecture review and rejects duplicate and stale decisions", () => {
    expect(recordOwnerDecision(row, saved, decision)).toBeUndefined();
    const review = recordDecision(row, snapshot, { ...returned, result: "fit",
      checks: Object.fromEntries(criteria.map((key) => [key, { checked: true, note: "" }])) as Decision["checks"] }, [])!;
    expect(pendingOwner(row, review)).toBe(true);
    expect(recordOwnerDecision({ ...row, revision: 9 }, review, decision)).toBeUndefined();
    const next = recordOwnerDecision(row, review, decision)!;
    expect(current(next).status).toBe("InReview");
    expect(pendingOwner(row, next)).toBe(false);
    expect(recordOwnerDecision(row, next, decision)).toBeUndefined();
    expect(next.decision).toEqual(review.decision);
  });

  it("requires a return comment and archives the owner decision on revision", () => {
    const skipped = { ...saved, plan: { ...saved.plan, skipArchitecture: true } };
    const input = { ...decision, result: "returned" as const, comment: "   " };
    expect(recordOwnerDecision(row, skipped, input)).toBeUndefined();
    const result = recordOwnerDecision(row, skipped, { ...input, comment: " Change scope " })!;
    const [restored] = readDrafts(JSON.stringify([result]));
    expect(current(restored).status).toBe("Returned");
    const next = createRevision(current(restored), restored)!;
    expect(next.history?.[0].ownerDecision?.comment).toBe("Change scope");
    expect(next.ownerDecision).toBeUndefined();
    expect(current(next).status).toBe("Draft");
  });
});
