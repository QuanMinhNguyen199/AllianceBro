import { describe, expect, it } from "vitest";
import { resolveUiVersion } from "./version";

describe("UI version", () => {
  it("uses the new UI unless the cookie asks for the classic one", () => {
    expect(resolveUiVersion()).toBe("new");
    expect(resolveUiVersion("old")).toBe("new");
    expect(resolveUiVersion("classic")).toBe("classic");
  });
});
