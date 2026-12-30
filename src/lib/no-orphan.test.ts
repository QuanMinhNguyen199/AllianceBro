import { describe, expect, it } from "vitest";
import { noOrphan } from "./no-orphan";

const lines = (text: string) => noOrphan(text).split(" ").map((part) => part.replaceAll("\u00a0", " "));

describe("noOrphan", () => {
  it("keeps up to three words on one line", () => {
    expect(lines("Tester")).toEqual(["Tester"]);
    expect(lines("Lê Minh Cường")).toEqual(["Lê Minh Cường"]);
  });

  it("starts and ends longer text with two words", () => {
    expect(lines("Go-live giai đoạn 1")).toEqual(["Go-live giai", "đoạn 1"]);
    expect(lines("Tích hợp hệ thống bán lẻ")).toEqual(["Tích hợp", "hệ", "thống", "bán lẻ"]);
  });

  it("never leaves a separator alone", () => {
    expect(lines("Rà soát / hạn")).toEqual(["Rà soát / hạn"]);
    expect(lines("PRJ-101 · Nâng cấp CRM bán lẻ")).toEqual(["PRJ-101 · Nâng", "cấp", "CRM", "bán lẻ"]);
  });
});
