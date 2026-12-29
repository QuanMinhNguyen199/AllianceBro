import { describe, expect, it } from "vitest";
import { latestDecided, sortWaiting, type DecidedRequest, type GovernanceRequest } from "./budget-change-model";

describe("sortWaiting", () => {
  it("lists the newest request first", () => {
    const req = (id: string, submittedAt: string) =>
      ({ id, submittedAt, type: "CLOSURE", projectCode: "", projectName: "" }) as unknown as GovernanceRequest;
    expect(sortWaiting([req("a", "2026-12-01"), req("b", "2026-12-20")]).map((r) => r.id)).toEqual(["b", "a"]);
  });
});

describe("latestDecided", () => {
  it("keeps the ten most recent decisions", () => {
    const list = Array.from({ length: 12 }, (_, i) => ({ id: `d${i}`, decidedAt: `2026-12-${String(i + 1).padStart(2, "0")}` }) as DecidedRequest);
    const result = latestDecided(list);
    expect(result).toHaveLength(10);
    expect(result[0].id).toBe("d11");
    expect(result.at(-1)?.id).toBe("d2");
  });
});
