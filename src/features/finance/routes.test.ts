import { describe, expect, it } from "vitest";
import { fundingListUrl, fundingReviewUrl, readFundingProjectId, readPage } from "./routes";

describe("readPage", () => {
  it("accepts positive integers only", () => {
    expect(readPage("3")).toBe(3);
    expect(readPage(["2", "5"])).toBe(2);
    for (const bad of [null, undefined, "", "0", "-1", "2.5", "abc", "//evil.com", "99999"]) {
      expect(readPage(bad)).toBe(1);
    }
  });
});

describe("funding URLs", () => {
  it("keeps only project search and status across a review", () => {
    const filters = new URLSearchParams({ q: "PRJ & BC", status: "RETURNED", tab: "history", decided: "old" });
    const query = "?page=2&q=PRJ+%26+BC&status=RETURNED";
    expect(fundingReviewUrl("p-103", 2, filters)).toBe("/finance/funding/p-103" + query);
    expect(fundingListUrl(2, undefined, filters)).toBe("/finance/funding" + query);
  });

  it("restores the exact funding ID from the encoded project link", () => {
    for (const id of ["bc:BC-CLM-02:v1:BC-CLM-02", "p-101", "p 1/2"]) {
      const segment = fundingReviewUrl(id, 1).split("/").at(-1)!;
      expect(readFundingProjectId(segment)).toBe(id);
    }
    expect(readFundingProjectId("%")).toBe("");
  });

  it("keeps the queue page on the way to the detail and back", () => {
    expect(fundingReviewUrl("p-101", 1)).toBe("/finance/funding/p-101");
    expect(fundingReviewUrl("p 1/2", 3)).toBe("/finance/funding/p%201%2F2?page=3");
    expect(fundingListUrl(1)).toBe("/finance/funding");
    expect(fundingListUrl(3, "p-101")).toBe("/finance/funding?page=3&decided=p-101");
  });
});
