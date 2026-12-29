import { describe, expect, it } from "vitest";
import { getPageCount, getPageRange } from "./pagination-range";

describe("getPageCount", () => {
  it("rounds up", () => {
    expect(getPageCount(51, 25)).toBe(3);
  });

  it("returns at least one page", () => {
    expect(getPageCount(0, 25)).toBe(1);
    expect(getPageCount(10, 0)).toBe(1);
  });
});

describe("getPageRange", () => {
  it("lists all pages up to seven", () => {
    expect(getPageRange(1, 0)).toEqual([1]);
    expect(getPageRange(2, 4)).toEqual([1, 2, 3, 4]);
    expect(getPageRange(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("shows the first five pages and a forward jump near the start", () => {
    expect(getPageRange(3, 10)).toEqual([1, 2, 3, 4, 5, { direction: "forward", page: 8 }, 10]);
  });

  it("keeps two neighbors on each side in the middle", () => {
    expect(getPageRange(10, 20)).toEqual([
      1, { direction: "back", page: 5 }, 8, 9, 10, 11, 12, { direction: "forward", page: 15 }, 20,
    ]);
  });

  it("shows the last five pages and a backward jump near the end", () => {
    expect(getPageRange(8, 10)).toEqual([1, { direction: "back", page: 3 }, 6, 7, 8, 9, 10]);
  });

  it("only inserts jumps for gaps and clamps jump targets at the boundaries", () => {
    expect(getPageRange(4, 8)).toEqual([1, 2, 3, 4, 5, 6, { direction: "forward", page: 8 }, 8]);
    expect(getPageRange(5, 8)).toEqual([1, { direction: "back", page: 1 }, 3, 4, 5, 6, 7, 8]);
  });

  it("clamps the current page", () => {
    expect(getPageRange(0, 10)).toEqual(getPageRange(1, 10));
    expect(getPageRange(99, 10)).toEqual(getPageRange(10, 10));
  });
});
