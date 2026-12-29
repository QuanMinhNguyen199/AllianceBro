import { getPageCount } from "@/components/shared/data-table/pagination-range";

export const pageSize = 10;
export const queues = ["architecture", "owner", "financeReview", "board", "funding", "changes"] as const;
export type Queue = (typeof queues)[number];

export type TaskKind = "release" | "benefits" | "update" | "adjust" | "rebook" | "start" | "caseReview" | "planReview" | "budgetReview" | "teamReview";
export type TaskRole = "resourceManager" | "caseOwner" | "controller" | "projectManager";

export interface Task {
  id: string;
  project: string;
  role: TaskRole;
  kind: TaskKind;
  proposalId?: string;
  due: string | null;
}

export interface MyActions {
  counts: Partial<Record<Queue, number>>;
  tasks: Task[];
}

export function getOpenTasks(tasks: Task[], completed: string[]) {
  const done = new Set(completed);
  return tasks.filter(task => !done.has(task.id));
}

export function getTaskPage(tasks: Task[], role: string, requested: number) {
  const filtered = tasks
    .filter((task) => !role || task.role === role)
    .sort((a, b) => (a.due ?? "9999-12-31").localeCompare(b.due ?? "9999-12-31"));
  const total = filtered.length;
  const pages = getPageCount(total, pageSize);
  const page = Math.max(1, Math.min(requested, pages));
  const offset = (page - 1) * pageSize;
  return { rows: filtered.slice(offset, offset + pageSize), page, pages, total, offset };
}
