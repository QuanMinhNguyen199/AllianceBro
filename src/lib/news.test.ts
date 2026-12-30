import { describe, expect, it } from "vitest";
import { isNew, nextSeen, readSeen } from "./news";

const entry = (count: number | undefined, viewing = false) => ({ key: "board", count, viewing });

describe("news marks", () => {
  it("marks a waiting item until its list is opened", () => {
    expect(isNew({}, entry(2))).toBe(true);
    expect(isNew({}, entry(2, true))).toBe(false);
    const seen = nextSeen({}, [entry(2, true)]);
    expect(seen).toEqual({ board: 2 });
    expect(isNew(seen, entry(2))).toBe(false);
    expect(isNew(seen, entry(3))).toBe(true);
  });

  it("marks an arrival after earlier items were finished", () => {
    const seen = nextSeen({ board: 2 }, [entry(0)]);
    expect(isNew(seen, entry(1))).toBe(true);
  });

  it("keeps the marks untouched while loading or unchanged", () => {
    const seen = { board: 2 };
    expect(nextSeen(seen, [entry(undefined), entry(2)])).toBe(seen);
    expect(isNew(seen, entry(undefined))).toBe(false);
  });

  it("ignores broken storage", () => {
    expect(readSeen(null)).toEqual({});
    expect(readSeen("[1]")).toEqual({});
    expect(readSeen("{oops")).toEqual({});
    expect(readSeen('{"board":2,"x":"y"}')).toEqual({ board: 2 });
  });
});
