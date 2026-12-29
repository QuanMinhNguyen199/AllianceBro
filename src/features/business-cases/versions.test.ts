import { expect, it } from "vitest";
import { submission } from "@/features/approvals/demo";
import { buildDemoDemands } from "@/features/demands/demo";
import { latestRows } from "@/features/demands/model";
import { steps } from "./model";
import { caseVersions, versionUrl } from "./versions";

const source = buildDemoDemands()[0];
const row = latestRows([source])[0];
const draft = { revision: 2, status: "Draft" } as const;
const returned = { revision: 1, status: "Returned" } as const;

it("loads the original demo version independently from edits to the current draft", () => {
  const versions = caseVersions({ ...row, name: "Changed", currency: "VND" }, source);
  expect(versions.map(v => v.revision)).toEqual([2, 1]);
  expect(versions[0]).toEqual(draft);
  const first = versions[1];
  expect(first).toMatchObject(returned);
  expect(first.snapshot?.form.name).toBe("TEST-E2E-2412");
  expect(first.snapshot?.form.architecture?.systems).toBe(first.snapshot?.form.name);
  expect(first.snapshot?.form.currency).toBe(source.currency);
  expect(first.snapshot?.plan.run?.currency).toBe(source.currency);
  expect(first.snapshot?.plan.costs[0].name).toBe("Hosting");
  expect(first.snapshot?.plan.lockedTotals?.npv).toBeDefined();
});

it("only offers versions for this case and never guesses missing revisions", () => {
  expect(caseVersions(row)).toEqual([draft]);
  expect(caseVersions(row, { ...source, code: "another" })).toEqual([draft]);
  expect(caseVersions({ ...row, revision: 1 }, source)).toHaveLength(1);
  expect(caseVersions({ ...row, revision: 4 }, source).map(v => v.revision)).toEqual([4, 1]);
});

it("prefers archived data and never replaces the latest version with a historical copy", () => {
  const first = { ...submission({ ...row, revision: 1 }), ownerDecision: {
    result: "returned" as const, at: 123, reviewer: "Owner", comment: "Please revise",
  } };
  const second = { ...first, revision: 2 };
  const latest = { ...row, revision: 3, status: "InReview" as const };
  const versions = caseVersions(latest, source, [first, second, { ...first, revision: 3 }, { ...first, revision: 4 }]);
  expect(versions.map(v => v.revision)).toEqual([3, 2, 1]);
  expect(versions[0]).toEqual({ revision: 3, status: "InReview" });
  expect(versions[2].snapshot).toBe(first);
  expect(versions[2].status).toBe("Returned");
});

it.each(steps)("keeps the %s step and inbox filters across both routes", step => {
  const params = new URLSearchParams("q=A%26B&status=Draft&page=2&step=intake");
  const locked = versionUrl(params, row.code, step, returned, true);
  expect(locked).toBe("/business-cases/DM-040?q=A%26B&status=Draft&page=2&version=1&step=" + step);
  const query = new URLSearchParams(locked.split("?")[1]);
  expect(versionUrl(query, row.code, step, draft, true)).toBe("/business-cases/DM-040/edit?q=A%26B&status=Draft&page=2&step=" + step);
  expect(versionUrl(query, row.code, step, draft, false)).not.toContain("/edit");
});

it("keeps the original approval context across multiple switches", () => {
  const params = new URLSearchParams("version=2&from=finance");
  const url = versionUrl(params, row.code, "review", returned, false);
  const next = versionUrl(new URLSearchParams(url.split("?")[1]), row.code, "review", draft, true);
  expect(next).toBe("/business-cases/DM-040?version=2&step=review&from=finance&fromVersion=2");
});
