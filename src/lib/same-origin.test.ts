import { describe, expect, it } from "vitest";
import { isSameOrigin } from "./same-origin";

const req = (headers: Record<string, string>) =>
  new Request("http://localhost:3000/api/x", { method: "POST", headers });

describe("isSameOrigin", () => {
  it("accepts matching Origin", () => {
    expect(isSameOrigin(req({ origin: "http://localhost:3000" }))).toBe(true);
  });
  it("rejects other Origin", () => {
    expect(isSameOrigin(req({ origin: "https://evil.example", "sec-fetch-site": "same-origin" }))).toBe(false);
  });
  it("rejects subdomain Origin", () => {
    expect(isSameOrigin(req({ origin: "http://x.localhost:3000" }))).toBe(false);
  });
  it("falls back to Sec-Fetch-Site same-origin when Origin is absent", () => {
    expect(isSameOrigin(req({ "sec-fetch-site": "same-origin" }))).toBe(true);
  });
  it("rejects when both are absent", () => {
    expect(isSameOrigin(req({}))).toBe(false);
  });
});
