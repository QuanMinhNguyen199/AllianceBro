import { describe, expect, it } from "vitest";
import * as classic from "@/classic/messages";
import { withClassic } from "./classic-messages";
import { en, vi } from "./messages";

describe("classic messages", () => {
  it.each([["vi", vi, classic.vi], ["en", en, classic.en]] as const)("keeps every classic text in %s", (_, current, old) => {
    const merged = withClassic(current, old);
    for (const [name, messages] of Object.entries(old)) {
      expect(merged[name as keyof typeof merged]).toMatchObject(messages);
    }
    expect(merged.common.ui.new).toBe(current.common.ui.new);
  });
});
