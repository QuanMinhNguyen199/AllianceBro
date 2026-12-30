import { describe, expect, it } from "vitest";
import { NAV_GROUPS, NAV_ITEMS } from "@/lib/nav";
import { resolveLocale } from "./locale";
import { en, vi } from "./messages";

function messageKeys(messages: object, prefix = ""): string[] {
  return Object.entries(messages).flatMap(([key, value]) => {
    const path = prefix + key;
    if (typeof value === "string") {
      expect(value.trim(), path).not.toBe("");
      return [path];
    }
    return messageKeys(value, path + ".");
  });
}

describe("PPM locale", () => {
  it("defaults to Vietnamese for missing or unsupported cookies", () => {
    expect(resolveLocale()).toBe("vi");
    expect(resolveLocale("fr")).toBe("vi");
    expect(resolveLocale("vi")).toBe("vi");
    expect(resolveLocale("en")).toBe("en");
  });

  it("keeps both dictionaries in sync", () => {
    expect(messageKeys(en).sort()).toEqual(messageKeys(vi).sort());
  });

  it("labels every sidebar group and entry in both languages", () => {
    for (const { label } of [...NAV_GROUPS, ...NAV_ITEMS]) {
      if (!label) continue;
      expect(vi.nav[label].trim()).toBeTruthy();
      expect(en.nav[label].trim()).toBeTruthy();
    }
  });
});
