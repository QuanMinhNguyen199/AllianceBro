import { describe, expect, it } from "vitest";
import { buildDemoDemands } from "@/features/demands/demo";
import { latestRows } from "@/features/demands/model";
import { demoForm } from "./demo";
import { mergeDrafts, readDrafts } from "./model";
import {
  emptyPlan, invalidParent, readiness, readyToRun, readyToSubmit, replaceItem, samplePhases,
  type Plan,
} from "./plan";

const initial = buildDemoDemands();
const row = latestRows(initial)[0];
const form = demoForm(row);
const candidate = {
  id: "a", name: "Portal", code: "WEB", start: "2027-01-01", end: "2027-03-31",
  manager: "", scope: "Delivery", deliverables: "",
};
const plan: Plan = {
  ...emptyPlan, projects: [candidate], operating: false, reason: "Covered centrally",
  resources: [{ id: "1", project: "a", group: "IT", role: "Developer", rate: "Senior · Vietnam", effort: "10" }],
  benefits: [{ id: "2", name: "Sales", type: "revenue", amount: "100", unit: "", project: "a",
    classification: "it", recurrence: "once", start: "2027-04-01", end: "" }],
};

describe("Business Case planning", () => {
  it("generates three steps inside the planned dates, including short projects", () => {
    for (const end of [candidate.start, "2027-01-02", candidate.end]) {
      const phases = samplePhases({ ...candidate, end }, ["a", "b", "c"]);
      expect(phases).toHaveLength(3);
      expect(phases[0].start).toBe(candidate.start);
      expect(phases[2].end).toBe(end);
      expect(phases.every((p) => p.start <= p.end && p.end <= end)).toBe(true);
    }
  });
  it("rejects cycles and parents from another project", () => {
    const [a, b] = samplePhases(candidate, ["a", "b"]);
    expect(invalidParent({ ...a, parent: b.id }, [a, b])).toBe(false);
    expect(invalidParent({ ...a, parent: b.id }, [a, { ...b, parent: a.id }])).toBe(true);
    expect(invalidParent({ ...a, parent: b.id }, [a, { ...b, project: "other" }])).toBe(true);
  });
  it("keeps linked lines when editing an existing candidate", () => {
    const projects = replaceItem(plan.projects, { ...candidate, code: "RENAMED" });
    expect(projects).toHaveLength(1);
    expect(readiness(form, { ...plan, projects }).resources).toBe(true);
    expect(readiness(form, { ...plan, projects: [] }).resources).toBe(false);
  });
  it("requires a reason or operating costs, benefits and a current simulation", () => {
    expect(readyToRun(form, plan)).toBe(true);
    expect(readyToRun(form, { ...plan, reason: " " })).toBe(false);
    expect(readyToRun(form, { ...plan, operating: true })).toBe(false);
    expect(readyToRun(form, { ...plan, benefits: [] })).toBe(false);
    expect(readyToSubmit(form, plan)).toBe(false);
    expect(readyToSubmit(form, { ...plan, simulated: true })).toBe(true);
    expect(readyToSubmit({ ...form, owner: "" }, { ...plan, simulated: true })).toBe(false);
  });
  it("checks dates, FX, rate cards, categories and KPI units before running", () => {
    expect(readyToRun({ ...form, currency: "XYZ" }, plan)).toBe(false);
    expect(readyToRun(form, { ...plan, projects: [{ ...candidate, scope: " " }] })).toBe(false);
    expect(readyToRun(form, { ...plan, resources: [{ ...plan.resources[0], rate: "Expired" }] })).toBe(false);
    const line = plan.benefits[0];
    expect(readyToRun(form, { ...plan, benefits: [{ ...line, end: "2025-01-01" }] })).toBe(false);
    expect(readyToRun(form, { ...plan, benefits: [{ ...line, type: "kpi" }] })).toBe(false);
    expect(readyToRun(form, { ...plan, operating: true, costs: [{ ...line, type: "hosting", classification: "nonIT" }] })).toBe(false);
  });
  it("restores the plan on reload and submits only the latest revision", () => {
    const draft = { code: row.code, created: row.created, form, plan: { ...plan, simulated: true }, submitted: true };
    const saved = readDrafts(JSON.stringify([draft]));
    expect(saved[0].plan).toEqual(draft.plan);
    expect(mergeDrafts(initial, saved)[0].versions).toEqual([
      { revision: 2, status: "InReview" }, { revision: 1, status: "Returned" },
    ]);
    expect(readDrafts(JSON.stringify([{ ...draft, plan: {} }]))).toEqual([]);
  });
});
