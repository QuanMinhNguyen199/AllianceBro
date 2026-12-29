import { describe, expect, it } from "vitest";
import { buildDemoRisks } from "./risk-demo";
import { statusActions, validateRaid, type RaidInput } from "./risk-model";

const input = (over: Partial<RaidInput> = {}): RaidInput => ({
  type: "RISK",
  title: "Licence renewal",
  ownerId: "u-an",
  severity: "HIGH",
  likelihood: "HIGH",
  impactArea: "COST",
  response: "MITIGATE",
  description: "",
  plan: "",
  dueDate: "",
  taskIds: ["t-32"],
  effect: "BLOCKED",
  ...over,
});

describe("RAID writes", () => {
  it("needs a title and an owner", () => {
    expect(validateRaid(input())).toBeNull();
    expect(validateRaid(input({ title: " " }))).toBe("titleOwner");
    expect(validateRaid(input({ ownerId: "" }))).toBe("titleOwner");
  });

  it("offers the next status steps", () => {
    expect(statusActions("OPEN")).toEqual(["MITIGATING", "CLOSED"]);
    expect(statusActions("MITIGATING")).toEqual(["CLOSED"]);
    expect(statusActions("CLOSED")).toEqual(["OPEN"]);
  });
});

// The demo stands in for ppm-api; keep the register consistent after the user's changes.
describe("buildDemoRisks with changes", () => {
  const code = "PRJ-103";

  it("adds a risk with the next key, its score and the linked tasks", () => {
    const base = buildDemoRisks(code);
    const lastRisk = Math.max(...base.items.filter((i) => i.type === "RISK").map((i) => Number(i.key.slice(-2))));
    const result = buildDemoRisks(code, [{ kind: "ADD", id: "new", input: input(), at: "2026-12-25" }]);
    const added = result.items.find((i) => i.id === "new");
    expect(added).toMatchObject({ key: `${code}-R${String(lastRisk + 1).padStart(2, "0")}`, score: 9, scoreLevel: "HIGH", owner: "Nguyễn Văn An", status: "OPEN" });
    expect(added?.affected).toEqual([{ task: "Tích hợp hệ thống", kind: "AT_RISK" }]);
  });

  it("uses the chosen effect for issues", () => {
    const result = buildDemoRisks(code, [{ kind: "ADD", id: "iss", input: input({ type: "ISSUE" }), at: "2026-12-25" }]);
    expect(result.items.find((i) => i.id === "iss")?.affected[0].kind).toBe("BLOCKED");
  });

  it("replays status, explanation and escalation in order", () => {
    const target = buildDemoRisks(code).items.find((i) => !i.escalated && i.status === "OPEN");
    expect(target).toBeDefined();
    const id = target!.id;
    const result = buildDemoRisks(code, [
      { kind: "PUSH", id, cause: "Vendor", explanation: "Need budget", at: "2026-12-25" },
      { kind: "STATUS", id, status: "MITIGATING", at: "2026-12-24" },
    ]);
    expect(result.items.find((i) => i.id === id)).toMatchObject({ status: "MITIGATING", escalated: true, boardExplanation: "Need budget" });
  });
});
