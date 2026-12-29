import { describe, expect, it } from "vitest";
import { buildDemoDemands } from "@/features/demands/demo";
import { latestRows } from "@/features/demands/model";
import { architectureChanged, emptyArchitecture } from "./architecture";
import { demoForm } from "./demo";
import { canEdit, caseUrl, emptyForm, inboxUrl, mergeDrafts, missingFields, readDrafts } from "./model";

const initial = buildDemoDemands(1800000000000);
const [draft, , , , approved] = latestRows(initial);
const form = { ...demoForm(draft), name: "Edited" };

describe("Business Case Intake", () => {
  it("keeps architecture optional and detects edits independently of the required intake fields", () => {
    const architecture = { ...emptyArchitecture, personalData: "no", systems: "Portal" };
    expect(architectureChanged(emptyArchitecture, undefined)).toBe(false);
    expect(architectureChanged(architecture, undefined)).toBe(true);
    expect(architectureChanged({ ...architecture }, architecture)).toBe(false);
    expect(architectureChanged(emptyArchitecture, architecture)).toBe(true);
    expect(missingFields({ ...form, architecture })).toEqual([]);
  });

  it("requires intake data and accepts an empty key result", () => {
    expect(missingFields(emptyForm)).toEqual(["name", "owner", "sponsor", "domain", "objective", "portfolio"]);
    expect(missingFields(form)).toEqual([]);
    expect(missingFields({ ...form, name: " ", objective: "\n" })).toEqual(["name", "objective"]);
  });

  it("adds one V1 and preserves older versions when a draft is edited", () => {
    const created = Date.now();
    const rows = mergeDrafts(initial, [
      { code: "DM-LOCAL-1", form, created },
      { code: draft.code, form, created },
    ]);
    expect(rows.length).toBe(initial.length + 1);
    expect(rows.at(-1)?.versions).toEqual([{ revision: 1, status: "Draft" }]);
    expect(rows[0].versions).toEqual(initial[0].versions);
    expect(rows[0].name).toBe("Edited");
  });

  it("does not apply saved edits to locked versions", () => {
    expect(canEdit(approved, true)).toBe(false);
    expect(canEdit(draft, false)).toBe(false);
    expect(canEdit(undefined, true)).toBe(true);
    expect(mergeDrafts(initial, [{ code: approved.code, form, created: 1 }])).toEqual(initial);
    expect(readDrafts("[null,{}]")).toEqual([]);
    expect(readDrafts("invalid")).toEqual([]);
  });

  it("keeps inbox filters without passing through a redirect or wizard step", () => {
    const params = new URLSearchParams("q=A%26B&status=Draft&page=2&step=review&returnTo=//example.com");
    expect(inboxUrl(params)).toBe("/demands?q=A%26B&status=Draft&page=2");
    expect(caseUrl(params, "DM-040", "intake")).toBe("/business-cases/DM-040/edit?q=A%26B&status=Draft&page=2&step=intake");
  });
});
