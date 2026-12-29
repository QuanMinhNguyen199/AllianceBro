import { expect, it } from "vitest";
import { buildDemoDemands } from "@/features/demands/demo";
import { mergeDrafts } from "@/features/business-cases/model";
import { latestRows } from "@/features/demands/model";
import { architectureCosts, architectureDemo, architectureExample } from "./architecture-demo";
import { financeDemo } from "./finance-demo";
import { reviewQueue } from "./review-queue";
import { recordDecision } from "./workflow";

it("moves the architecture request to Gate 1 while keeping its reviewed version", () => {
  const { demands, drafts } = financeDemo(architectureDemo(buildDemoDemands(), []), []);
  const rows = mergeDrafts(demands, drafts);
  const { waiting } = reviewQueue("architecture", rows, drafts);
  expect(waiting).toHaveLength(1);
  const item = waiting[0];
  expect(item).toMatchObject({ code: "DEM-261224-TEST01", revision: 3 });
  expect(architectureCosts(item)).toMatchObject({ project: 175320, operating: 67500 });
  const row = latestRows(rows).find(r => r.code === item.code)!;
  const saved = recordDecision(row, item, architectureExample.decision!, [])!;
  const next = [...drafts, saved];
  const updated = mergeDrafts(demands, next);
  const queue = reviewQueue("architecture", updated, next, [architectureExample]);
  expect(queue.waiting).toHaveLength(0);
  expect(queue.reviewed.map(record => record.code)).toEqual([item.code, architectureExample.code]);
  expect(reviewQueue("owner", updated, next).waiting[0].code).toBe(item.code);
});

it("matches the reviewed resource and operating totals to the example lines", () => {
  const { resources, costs, project, operating } = architectureCosts(architectureExample);
  expect(resources).toHaveLength(7);
  expect(costs).toHaveLength(2);
  expect(resources.reduce((sum, line) => sum + (line.amount ?? 0), 0)).toBe(project);
  expect(costs.reduce((sum, line) => sum + line.amount, 0)).toBe(operating);
});
