import { describe, expect, it } from "vitest";
import { buildDemoActions } from "./demo";
import { getOpenTasks, getTaskPage, queues } from "./model";
import { getMenu } from "@/lib/nav";
import { buildMeFixture } from "@/lib/bff/me.fixture";

describe("My Actions", () => {
  const { tasks, counts } = buildDemoActions();

  it("is the only home entry and requires ppm.access", () => {
    const me = buildMeFixture({ sub: "test" });
    expect(getMenu(me).filter((item) => item.href === "/").map((item) => item.label)).toEqual(["myActions"]);
    expect(getMenu({ ...me, permissions: ["demand.read"] }).some((item) => item.href === "/")).toBe(false);
  });

  it("keeps queue counts separate from unique open tasks", () => {
    expect(queues.map((key) => counts[key])).toEqual([0, 0, 2, 3, undefined, 1]);
    expect(new Set(tasks.map((task) => task.id)).size).toBe(39);
    expect(getTaskPage(tasks, "", 1)).toMatchObject({ total: 39, pages: 4, offset: 0 });
    expect(getTaskPage(tasks, "", 1).rows).toHaveLength(10);
    expect(getTaskPage(tasks, "", 4).rows).toHaveLength(9);
  });

  it("shows the earliest deadlines first across pages", () => {
    const input = [...tasks].reverse();
    const first = getTaskPage(input, "", 1);
    expect(first.rows.every((task) => task.due === "2026-12-17")).toBe(true);
    expect(input[0]).toBe(tasks.at(-1));
  });

  it("filters before paging and puts undated tasks last", () => {
    const input = [{ ...tasks[0], due: null }, tasks[1], tasks[8]];
    expect(getTaskPage(input, "resourceManager", 1).rows).toEqual([tasks[8], input[0]]);
  });

  it("hides only the finished task, even when two tasks share a project", () => {
    const completed = [tasks[0].id, tasks[0].id, "board-g3-caseReview"];
    const open = getOpenTasks(tasks, completed);
    expect(open).toHaveLength(38);
    expect(open.filter(task => task.project === "PBR-CUS-021")).toEqual([tasks[1]]);
    expect(getOpenTasks(tasks, [])).toHaveLength(39);
  });

  it("keeps the selected role and clamps the page after the last item on page two is done", () => {
    const last = getTaskPage(tasks, "resourceManager", 2);
    expect(last.rows).toHaveLength(1);
    const open = getOpenTasks(tasks, [last.rows[0].id]);
    const filtered = getTaskPage(open, "resourceManager", 2);
    expect(filtered).toMatchObject({ total: 10, pages: 1, page: 1 });
    expect(filtered.rows.every(task => task.role === "resourceManager")).toBe(true);
  });

  it("returns to the previous page after the final row is completed", () => {
    expect(getTaskPage(tasks.slice(0, 30), "", 4)).toMatchObject({ page: 3, pages: 3, total: 30 });
    expect(getTaskPage([], "", 4)).toMatchObject({ page: 1, rows: [], total: 0 });
  });
});
