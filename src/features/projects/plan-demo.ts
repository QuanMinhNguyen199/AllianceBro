import { demoProjectOverview } from "./demo";
import type { PlanChange } from "./plan-edits";
import type { DeliveryMethod, PlanMilestone, ProjectPlan, TaskStatus, WbsRow } from "./plan-model";

// Sample plan data for UI review until ppm-api exposes the project plan endpoints. applyPlanChanges
// also applies this session's plan changes the way the API would (setup, new rows, baseline).

const TODAY = "2026-12-24";

const PEOPLE = [
  { id: "u-an", name: "Nguyễn Văn An" },
  { id: "u-binh", name: "Trần Thị Bình" },
  { id: "u-cuong", name: "Lê Minh Cường" },
  { id: "u-dung", name: "Phạm Thu Dung" },
];

const phases: { name: string; months: [number, number]; status: TaskStatus; progress: number; tasks: [string, string, TaskStatus, number][] }[] = [
  { name: "Khởi tạo", months: [0, 1], status: "DONE", progress: 1, tasks: [["Chốt phạm vi", "Nguyễn Văn An", "DONE", 1], ["Lập kế hoạch chi tiết", "Nguyễn Văn An", "DONE", 1]] },
  { name: "Phân tích & thiết kế", months: [2, 4], status: "DONE", progress: 1, tasks: [["Thu thập yêu cầu", "Trần Thị Bình", "DONE", 1], ["Thiết kế giải pháp", "Lê Minh Cường", "DONE", 1]] },
  { name: "Xây dựng", months: [5, 10], status: "IN_PROGRESS", progress: 0.55, tasks: [["Phát triển module lõi", "Lê Minh Cường", "IN_PROGRESS", 0.7], ["Tích hợp hệ thống", "Phạm Thu Dung", "BLOCKED", 0.3], ["Chuyển đổi dữ liệu", "Phạm Thu Dung", "NOT_STARTED", 0]] },
  { name: "Kiểm thử", months: [10, 13], status: "NOT_STARTED", progress: 0, tasks: [["Kiểm thử tích hợp", "Trần Thị Bình", "NOT_STARTED", 0], ["UAT", "Trần Thị Bình", "NOT_STARTED", 0]] },
  { name: "Triển khai", months: [14, 15], status: "NOT_STARTED", progress: 0, tasks: [["Go-live", "Nguyễn Văn An", "NOT_STARTED", 0]] },
];

const monthDate = (start: Date, offset: number, end = false) => {
  const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + offset + (end ? 1 : 0), end ? 0 : 1));
  return d.toISOString().slice(0, 10);
};

// fresh = a newly set up plan: nothing started yet
function buildWbs(code: string, start: Date, fresh: boolean, withTasks = true): WbsRow[] {
  return phases.flatMap((ph, i) => {
    const ps = monthDate(start, ph.months[0]);
    const pe = monthDate(start, ph.months[1], true);
    const status = fresh ? "NOT_STARTED" : ph.status;
    const phaseRow: WbsRow = {
      id: `${code}-p${i + 1}`,
      wbs: `${i + 1}.0`,
      name: ph.name,
      isPhase: true,
      assignee: null,
      plannedStart: ps,
      plannedEnd: pe,
      actualStart: status === "NOT_STARTED" ? null : ps,
      actualEnd: status === "DONE" ? pe : null,
      effortDays: withTasks ? ph.tasks.length * 20 : 0,
      status,
      progress: fresh ? 0 : ph.progress,
    };
    if (!withTasks) return [phaseRow];
    const tasks = ph.tasks.map(([name, who, taskStatus, progress], k): WbsRow => {
      const s = fresh ? "NOT_STARTED" : taskStatus;
      return {
        id: `${code}-p${i + 1}-t${k + 1}`,
        wbs: `${i + 1}.${k + 1}`,
        name,
        isPhase: false,
        assignee: who,
        plannedStart: ps,
        plannedEnd: pe,
        actualStart: s === "NOT_STARTED" ? null : ps,
        actualEnd: s === "DONE" ? pe : null,
        effortDays: 20,
        status: s,
        progress: fresh ? 0 : progress,
      };
    });
    return [phaseRow, ...tasks];
  });
}

export function buildDemoPlan(code: string): ProjectPlan {
  const project = demoProjectOverview.projects.find((p) => p.code === code);
  const start = new Date(`${project?.start ?? "2026-03-01"}T00:00:00Z`);
  const notSetUp = !project || project.phase === "AWAITING_KICKOFF" || project.phase === "INITIATING";
  const budget = project?.approvedBudget ?? 0;
  const spent = project?.actualSpend ?? 0;

  const wbs = notSetUp ? [] : buildWbs(code, start, false);
  const tasks = wbs.filter((w) => !w.isPhase);
  const count = (s: TaskStatus) => tasks.filter((t) => t.status === s).length;
  const eac = Math.round(budget * (project?.spendSignal === "AHEAD" ? 1.08 : 0.97));

  return {
    status: notSetUp ? "NOT_STARTED" : "BASELINED",
    method: notSetUp ? null : project?.deliveryModel === "Agile" ? "AGILE" : project?.deliveryModel === "Operational" ? "OPERATIONAL" : "WATERFALL",
    projectManager: notSetUp ? null : "Nguyễn Văn An",
    businessCase: `BC ${project?.name ?? code}`,
    allocatedBudget: budget,
    approvedStart: project?.start ?? null,
    approvedEnd: project?.end ?? null,
    people: PEOPLE,
    costCenter: "CC-4050",
    kpis: {
      progress: tasks.length ? tasks.reduce((s, t) => s + t.progress, 0) / tasks.length : 0,
      tasksDone: count("DONE"),
      tasksTotal: tasks.length,
      tasksBlocked: count("BLOCKED"),
      milestonesAchieved: 2,
      milestonesTotal: 5,
      milestonesOverdue: project?.lateMilestones ?? 0,
      finishVarianceDays: notSetUp ? null : project?.health === "RED" ? 21 : project?.health === "AMBER" ? 7 : 0,
      forecastFinish: project?.end ?? null,
      baselineFinish: project?.end ?? null,
      overdueItems: count("BLOCKED"),
      budgetConsumed: budget ? spent / budget : 0,
      spent,
      elapsed: project?.elapsedRatio ?? 0,
    },
    workStatus: { DONE: count("DONE"), IN_PROGRESS: count("IN_PROGRESS"), BLOCKED: count("BLOCKED"), NOT_STARTED: count("NOT_STARTED") },
    outlook: { estimateAtCompletion: eac, actual: spent, remaining: eac - spent, allocated: budget, over: eac - budget },
    timeline: { start: monthDate(start, 0), end: monthDate(start, 15, true), today: TODAY },
    wbs,
    milestones: notSetUp
      ? []
      : [
          { id: "ms1", name: "Chốt phạm vi", targetDate: monthDate(start, 1, true), actualDate: monthDate(start, 1, true), status: "ACHIEVED", daysLate: null },
          { id: "ms2", name: "Duyệt thiết kế", targetDate: monthDate(start, 4, true), actualDate: monthDate(start, 4, true), status: "ACHIEVED", daysLate: null },
          { id: "ms3", name: "Hoàn tất xây dựng", targetDate: monthDate(start, 10, true), actualDate: null, status: project?.health === "RED" ? "MISSED" : "AT_RISK", daysLate: project?.health === "RED" ? 14 : -12 },
          { id: "ms4", name: "UAT hoàn tất", targetDate: monthDate(start, 13, true), actualDate: null, status: "PLANNED", daysLate: -98 },
          { id: "ms5", name: "Go-live", targetDate: monthDate(start, 15, true), actualDate: null, status: "PLANNED", daysLate: -160 },
        ],
    sourcePhases: phases.map((ph, i) => ({
      id: `src-${i}`,
      name: ph.name,
      order: i + 1,
      start: monthDate(start, ph.months[0]),
      end: monthDate(start, ph.months[1], true),
      milestone: i === phases.length - 1,
    })),
    changes: notSetUp
      ? []
      : [
          { id: "c2", kind: "CHANGE", method: null, confirmedAt: "2026-10-02", whatChanged: "Dời mốc Hoàn tất xây dựng thêm 2 tuần", reason: "Nhà cung cấp chậm bàn giao môi trường", status: "RECORDED" },
          { id: "c1", kind: "BASELINE", method: "WATERFALL", confirmedAt: "2026-04-05", whatChanged: `Kế hoạch kết thúc ${monthDate(start, 15, true)}`, reason: "Baseline sau khởi động", status: "CONFIRMED" },
        ],
    costLines: [
      { id: "cl1", category: "Nhân sự", description: "Đội phát triển nội bộ", recurring: false, from: monthDate(start, 2), to: monthDate(start, 13), amount: Math.round(budget * 0.55) },
      { id: "cl2", category: "Bản quyền", description: "Giấy phép nền tảng", recurring: true, from: monthDate(start, 6), to: null, amount: Math.round(budget * 0.2) },
      { id: "cl3", category: "Dịch vụ", description: "Tư vấn tích hợp", recurring: false, from: monthDate(start, 5), to: monthDate(start, 9), amount: Math.round(budget * 0.25) },
    ],
    costLinesTotal: budget,
    sharedCostLines: { count: 1, amount: 15000 },
  };
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

// Replays this session's changes (stored newest first) on top of the sample plan.
export function applyPlanChanges(base: ProjectPlan, code: string, changes: PlanChange[] = [], today = TODAY): ProjectPlan {
  if (!changes.length) return base;
  const project = demoProjectOverview.projects.find((p) => p.code === code);
  const start = new Date(`${project?.start ?? "2026-03-01"}T00:00:00Z`);
  let plan: ProjectPlan = { ...base, wbs: [...base.wbs], milestones: [...base.milestones], changes: [...base.changes] };
  const record = (whatChanged: string, reason: string, at: string, kind: "BASELINE" | "CHANGE" = "CHANGE", method: DeliveryMethod | null = null) =>
    plan.changes.unshift({ id: `ch-${plan.changes.length + 1}`, kind, method, confirmedAt: at.slice(0, 10), whatChanged, reason, status: kind === "BASELINE" ? "CONFIRMED" : "RECORDED" });

  for (const change of [...changes].reverse()) {
    if (change.kind === "SETUP") {
      const wbs =
        change.source === "BLANK"
          ? [{ ...buildWbs(code, start, true, false)[0], id: `${code}-p1`, name: "Triển khai", plannedEnd: plan.timeline.end }]
          : buildWbs(code, start, true, change.source === "TEMPLATE");
      plan = { ...plan, status: "DRAFT", method: change.method, projectManager: plan.projectManager ?? PEOPLE[0].name, wbs, milestones: [] };
    } else if (change.kind === "TASK") {
      const { input } = change;
      const phaseAt = plan.wbs.findIndex((w) => w.id === input.phaseId);
      if (phaseAt < 0) continue;
      const phase = plan.wbs[phaseAt];
      let end = phaseAt + 1;
      while (end < plan.wbs.length && !plan.wbs[end].isPhase) end++;
      const row: WbsRow = {
        id: change.id,
        wbs: `${phase.wbs.split(".")[0]}.${end - phaseAt}`,
        name: input.name.trim(),
        isPhase: false,
        assignee: PEOPLE.find((p) => p.id === input.assigneeId)?.name ?? null,
        plannedStart: input.start,
        plannedEnd: input.end,
        actualStart: null,
        actualEnd: null,
        effortDays: input.effortDays,
        status: "NOT_STARTED",
        progress: 0,
      };
      plan.wbs.splice(end, 0, row);
      if (plan.status === "BASELINED" || plan.status === "REBASELINING") record(`Thêm công việc sau baseline: ${row.name} (${input.start} – ${input.end})`, change.reason, change.at);
    } else if (change.kind === "MILESTONE") {
      const { input } = change;
      const ms: PlanMilestone = { id: change.id, name: input.name.trim(), targetDate: input.targetDate, actualDate: null, status: "PLANNED", daysLate: -daysBetween(today, input.targetDate) };
      plan.milestones = [...plan.milestones, ms].sort((a, b) => a.targetDate.localeCompare(b.targetDate));
      if (plan.status === "BASELINED" || plan.status === "REBASELINING") record(`Thêm mốc sau baseline: ${ms.name} (${input.targetDate})`, change.reason, change.at);
    } else if (change.kind === "REBASELINE") {
      plan = { ...plan, status: "REBASELINING" };
    } else {
      const tasks = plan.wbs.filter((w) => !w.isPhase);
      const finish = tasks.reduce((max, w) => (w.plannedEnd > max ? w.plannedEnd : max), tasks[0]?.plannedEnd ?? today);
      const version = plan.changes.filter((c) => c.kind === "BASELINE").length + 1;
      plan.changes = plan.changes.map((c) => (c.kind === "BASELINE" ? { ...c, status: "SUPERSEDED" } : c));
      record(`Baseline v${version}: kế hoạch kết thúc ${finish}`, change.note.trim(), change.at, "BASELINE", plan.method);
      plan = { ...plan, status: "BASELINED", kpis: { ...plan.kpis, baselineFinish: finish, forecastFinish: finish, finishVarianceDays: 0 } };
    }
  }

  const tasks = plan.wbs.filter((w) => !w.isPhase);
  const count = (s: TaskStatus) => tasks.filter((t) => t.status === s).length;
  return {
    ...plan,
    kpis: {
      ...plan.kpis,
      progress: tasks.length ? tasks.reduce((s, t) => s + t.progress, 0) / tasks.length : 0,
      tasksDone: count("DONE"),
      tasksTotal: tasks.length,
      tasksBlocked: count("BLOCKED"),
      milestonesAchieved: plan.milestones.filter((m) => m.status === "ACHIEVED").length,
      milestonesTotal: plan.milestones.length,
    },
    workStatus: { DONE: count("DONE"), IN_PROGRESS: count("IN_PROGRESS"), BLOCKED: count("BLOCKED"), NOT_STARTED: count("NOT_STARTED") },
  };
}
