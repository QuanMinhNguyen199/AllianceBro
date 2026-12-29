import { validatedVersion } from "@/features/business-cases/validated-version";
import { reviewedVersion } from "./demo";
import { financeChecks } from "./finance-quality";
import { ownershipCost } from "./finance-data";
import { boardHistory } from "./board-demo";
import { financeHistory } from "./finance-demo";
import { expect, it } from "vitest";
import { gateDetails } from "./gate-details";
import { ownerHistory } from "./owner-demo";

it("keeps the simulated project cost and flags the approved case for rerun", () => {
  const approved = gateDetails(ownerHistory[0]);
  expect(approved.totals?.project).toBe(310250);
  expect(approved.stale).toBe(true);
  expect(approved.resources).toHaveLength(3);
  expect(gateDetails(ownerHistory[1]).totals).toEqual(approved.totals);
});

it("keeps negative NPV and missing payback for the returned case", () => {
  const returned = gateDetails(ownerHistory[2]);
  expect(returned.totals?.npv).toBe(-90961);
  expect(returned.totals?.months).toBeUndefined();
  expect(returned.resources).toHaveLength(6);
});

it("scopes chatbot cost and benefit lines to the submitted version", () => {
  const item = { ...ownerHistory[0], ...reviewedVersion("DEM-261224-TEST01", "Chatbot", "QA", 3), code: "DEM-261224-TEST01", revision: 3, round: 1 };
  const { financialLines, totals } = gateDetails(item);
  expect(financialLines.costs.map(c => c.amount)).toEqual(["1500", "30000", "24000", "12000"]);
  expect(financialLines.benefits).toHaveLength(6);
  expect(financialLines.benefits.filter(b => b.type === "kpi").map(b => [b.amount, b.unit]))
    .toEqual([["25", "percentage"], ["4.3", "score"]]);
  expect(totals).toMatchObject({ costs: 337000, benefits: 642000 });
  const validated = validatedVersion({ ...item.form, code: item.code, revision: item.revision, status: "Validated", created: 0 },
    { ...item, created: 0, submitted: true });
  expect(validated.totals).toEqual(totals);
  expect(validated.totals?.npv).toBe(52893);
  expect(ownershipCost(item)?.total).toBe(512320);
  expect(financeChecks(item).filter(check => !check.ok)).toEqual([]);
  expect(reviewedVersion(item.code, "Chatbot", "QA", 4).plan.costs).toHaveLength(1);
  expect(gateDetails(ownerHistory[2]).financialLines.costs).toHaveLength(0);
});

it("supplies locked project data for every reviewed item", () => {
  for (const item of [...ownerHistory, ...financeHistory, ...boardHistory]) {
    expect(item.plan.projects.length).toBeGreaterThan(0);
    expect(gateDetails(item).totals).toBeDefined();
  }
});
