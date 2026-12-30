import { describe, expect, it } from "vitest";
import { pageKind } from "./page-kind";

describe("pageKind", () => {
  it("tells overviews, records and lists apart, whatever the query", () => {
    expect(pageKind("/projects?project=PRJ-101")).toBe("overview");
    expect(pageKind("/projects/plan")).toBe("record");
    expect(pageKind("/business-cases/DM-034?version=1")).toBe("record");
    expect(pageKind("/finance/funding")).toBe("list");
    expect(pageKind("/finance/funding/PRJ-101")).toBe("record");
    expect(pageKind("/")).toBe("list");
  });
});
