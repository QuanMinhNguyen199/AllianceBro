import type { MyActions, Task, TaskKind, TaskRole } from "./model";

const assigned: Record<TaskKind, TaskRole> = {
  caseReview: "caseOwner", planReview: "controller", budgetReview: "controller", teamReview: "resourceManager",
  release: "resourceManager",
  benefits: "caseOwner",
  update: "caseOwner",
  adjust: "controller",
  rebook: "resourceManager",
  start: "projectManager",
};

// All-roles demo only. Queue counts and assigned tasks are independent in ActItems.
export function buildDemoActions(): MyActions {
  const tasks: Task[] = [];
  function add(project: string, day: number, ...kinds: TaskKind[]) {
    for (const kind of kinds) {
      tasks.push({
        id: project + "-" + kind,
        project,
        role: assigned[kind],
        kind,
        due: "2026-12-" + day,
      });
    }
  }

  add("PBR-CUS-021", 17, "release", "benefits");
  add("PBR-OPS-012", 17, "release", "benefits");
  add("PBR-CMP-001", 17, "update", "adjust", "rebook");
  add("PBR-CRM-015", 17, "start");
  add("PBR-ICP-030", 17, "release", "benefits");
  for (const [index, code] of ["PAY", "DWH", "APP", "OPS", "MKT", "CRM", "WEB"].entries()) {
    add("PBR-" + code + "-04" + index, 18 + index, "release", "benefits");
    add("PBR-" + code + "-05" + index, 18 + index, "update", "adjust");
  }
  add("PBR-ITP-062", 25, "start");

  return {
    counts: { architecture: 0, owner: 0, financeReview: 2, board: 3, changes: 1 },
    tasks,
  };
}
