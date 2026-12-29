import { demoProjectOverview } from "./demo";
import type { Rag } from "./model";
import type { ProjectStatus, RagChange, RagDimension, RagSet } from "./status-model";
import type { BenefitRecord, ReportRecord, ReportSuggestion } from "./status-report-form";

// Sample status data for UI review until ppm-api exposes the status report endpoints.

const cycle: Rag[] = ["GREEN", "GREEN", "AMBER", "GREEN", "AMBER", "RED"];
const ragSet = (seed: number): RagSet => ({
  overall: cycle[seed % 6],
  schedule: cycle[(seed + 1) % 6],
  budget: cycle[(seed + 2) % 6],
  scope: "GREEN",
  risk: cycle[(seed + 3) % 6],
  resource: seed % 4 === 0 ? null : cycle[(seed + 4) % 6],
});

export function buildDemoStatus(code: string): ProjectStatus {
  const project = demoProjectOverview.projects.find((p) => p.code === code);
  const seed = Number(code.replace(/\D/g, "")) || 1;
  if (!project || project.phase === "AWAITING_KICKOFF") {
    return {
      latest: null,
      publishedCount: 0,
      hasDraft: false,
      history: [],
      investment: { costPlan: 0, allocated: 0, notAllocated: 0, projects: [], costItems: [], costItemsTotal: { allocated: 0, actual: 0, forecast: 0, variance: 0 } },
      benefits: [],
    };
  }

  const weeks = 12;
  const history = Array.from({ length: weeks }, (_, i) => {
    const week = 51 - i;
    const day = new Date(Date.UTC(2026, 11, 21 - i * 7));
    return {
      id: `${code}-w${week}`,
      period: `Week ${week}`,
      reportedAt: day.toISOString(),
      draft: i === 0 && seed % 2 === 1,
      rag: i === 0 && project.health ? { ...ragSet(seed + i), overall: project.health } : ragSet(seed + i),
      narrative: i % 3 === 0 ? "Tiến độ ổn định, đang theo dõi rủi ro nhà cung cấp." : "Hoàn thành các hạng mục tuần, chưa có vướng mắc mới.",
    };
  });
  const published = history.filter((h) => !h.draft);
  const latestRow = published[0];
  const previous = published[1];
  const rank = (r: Rag | null) => (r === "GREEN" ? 3 : r === "AMBER" ? 2 : r === "RED" ? 1 : 0);
  const change = Object.fromEntries(
    Object.entries(latestRow.rag).map(([k, v]) => {
      const before = previous?.rag[k as keyof RagSet] ?? null;
      const value = !previous ? "FIRST" : rank(v) > rank(before) ? "BETTER" : rank(v) < rank(before) ? "WORSE" : "SAME";
      return [k, value];
    }),
  ) as Record<RagDimension, RagChange>;
  const eac = Math.round(project.approvedBudget * (project.spendSignal === "AHEAD" ? 1.08 : 0.97));
  const planned = Math.round(project.elapsedRatio * 100);
  const actual = Math.max(0, planned - (project.health === "RED" ? 14 : project.health === "AMBER" ? 6 : 0));

  return {
    latest: {
      period: latestRow.period,
      publishedAt: latestRow.reportedAt,
      periodStart: new Date(Date.parse(latestRow.reportedAt) - 6 * 86400000).toISOString(),
      periodEnd: latestRow.reportedAt,
      rag: latestRow.rag,
      change,
      progress: { planned, actual, pointsBehind: planned - actual },
      cost: {
        actual: project.actualSpend,
        estimateAtCompletion: eac,
        approvedBudget: project.approvedBudget,
        over: eac - project.approvedBudget,
        overRatio: (eac - project.approvedBudget) / project.approvedBudget,
      },
      attention: demoProjectOverview.attention
        .filter((a) => a.projectCode === code)
        .slice(0, 4)
        .map((a) => ({ kind: a.kind, message: a.message })),
      summary: `Dự án ${project.name} đang ở giai đoạn thực hiện. Các hạng mục chính bám kế hoạch, cần theo dõi chi phí.`,
      achievements: "Hoàn tất thiết kế chi tiết; bàn giao môi trường kiểm thử.",
      nextPriorities: "Bắt đầu kiểm thử tích hợp; chốt kế hoạch đào tạo người dùng.",
      rationale: project.health === "GREEN" ? null : "Chậm bàn giao từ nhà cung cấp; đã thống nhất kế hoạch khắc phục trong 2 tuần.",
    },
    publishedCount: published.length,
    hasDraft: history.some((h) => h.draft),
    history,
    investment: {
      costPlan: Math.round(project.approvedBudget * 1.2),
      allocated: project.approvedBudget,
      notAllocated: Math.round(project.approvedBudget * 0.2),
      projects: [
        { code: project.code, name: project.name, budget: project.approvedBudget, actual: project.actualSpend, forecast: eac, variance: project.approvedBudget - eac, health: project.health },
      ],
      costItems: [
        { id: "ci1", name: "Phát triển phần mềm", allocated: Math.round(project.approvedBudget * 0.6), actual: Math.round(project.actualSpend * 0.7), spentRatio: (project.actualSpend * 0.7) / (project.approvedBudget * 0.6), forecast: Math.round(eac * 0.62), variance: Math.round(project.approvedBudget * 0.6 - eac * 0.62) },
        { id: "ci2", name: "Bản quyền", allocated: Math.round(project.approvedBudget * 0.25), actual: Math.round(project.actualSpend * 0.2), spentRatio: (project.actualSpend * 0.2) / (project.approvedBudget * 0.25), forecast: Math.round(eac * 0.25), variance: Math.round(project.approvedBudget * 0.25 - eac * 0.25) },
        { id: "ci3", name: "Đào tạo", allocated: Math.round(project.approvedBudget * 0.15), actual: Math.round(project.actualSpend * 0.1), spentRatio: (project.actualSpend * 0.1) / (project.approvedBudget * 0.15), forecast: Math.round(eac * 0.13), variance: Math.round(project.approvedBudget * 0.15 - eac * 0.13) },
      ],
      costItemsTotal: { allocated: project.approvedBudget, actual: project.actualSpend, forecast: eac, variance: project.approvedBudget - eac },
    },
    benefits: [
      { id: "b1", name: "Giảm thời gian xử lý hồ sơ", measuredAt: "2026-12-01", target: 30, unit: "%", actual: 12, achievedRatio: 0.4, note: "Đo trên nhóm thí điểm" },
      { id: "b2", name: "Mức hài lòng khách hàng (NPS)", measuredAt: null, target: 45, unit: "điểm", actual: null, achievedRatio: null, note: "" },
    ],
  };
}

// ---------- Demo writes, applied the way the API would ----------

// ISO 8601 week number and its Monday..Friday.
export function isoWeek(date: Date): { week: number; monday: string; friday: string } {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dow = (d.getUTCDay() + 6) % 7;
  const monday = new Date(d.getTime() - dow * 86_400_000);
  const thursday = new Date(monday.getTime() + 3 * 86_400_000);
  // the week belongs to the year of its Thursday
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  const week = 1 + Math.floor((thursday.getTime() - yearStart) / 86_400_000 / 7);
  const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
  return { week, monday: iso(monday.getTime()), friday: iso(monday.getTime() + 4 * 86_400_000) };
}

export function buildDemoSuggestion(code: string, today = new Date()): ReportSuggestion {
  const project = demoProjectOverview.projects.find((p) => p.code === code);
  const { week, monday, friday } = isoWeek(today);
  const planned = Math.round((project?.elapsedRatio ?? 0) * 100);
  const actual = Math.max(0, planned - (project?.health === "RED" ? 14 : project?.health === "AMBER" ? 6 : 0));
  const budget = project?.approvedBudget ?? 0;
  const eac = Math.round(budget * (project?.spendSignal === "AHEAD" ? 1.08 : 0.97));
  const late = project?.lateMilestones ?? 0;
  const high = project?.highRisks ?? 0;
  const schedule: Rag = late > 0 || planned - actual > 15 ? "RED" : planned - actual > 5 ? "AMBER" : "GREEN";
  const budgetRag: Rag = !budget ? "GREEN" : eac / budget - 1 > 0.05 ? "RED" : eac > budget ? "AMBER" : "GREEN";
  const risk: Rag = high > 0 ? "RED" : (project?.openRisks ?? 0) > 0 ? "AMBER" : "GREEN";
  const resource: Rag = code === "PRJ-103" ? "AMBER" : "GREEN";
  const all = [schedule, budgetRag, risk, resource];
  const overall: Rag = all.includes("RED") ? "RED" : all.includes("AMBER") ? "AMBER" : "GREEN";
  return {
    week,
    periodStart: monday,
    periodEnd: friday,
    rag: { overall, schedule, budget: budgetRag, scope: "GREEN", risk, resource },
    plannedProgress: planned,
    actualProgress: actual,
    lateMilestones: late,
    highRisks: high,
    pendingBookings: resource === "AMBER" ? 1 : 0,
    forecastRatio: budget ? eac / budget : 0,
    approvedBudget: budget,
    actualCost: project?.actualSpend ?? 0,
    suggestedEac: eac,
  };
}

const rank = (r: Rag | null) => (r === "GREEN" ? 3 : r === "AMBER" ? 2 : r === "RED" ? 1 : 0);

export function applyStatusWrites(base: ProjectStatus, suggestion: ReportSuggestion, reports: ReportRecord[], benefits: BenefitRecord[]): ProjectStatus {
  let status = base;
  const period = `Week ${suggestion.week}`;
  const report = reports[0];
  if (report) {
    const rag: RagSet = report.form.rag;
    const row = { id: `local-${report.code}-w${report.week}`, period, reportedAt: report.at, draft: report.status === "DRAFT", rag, narrative: report.form.summary };
    const history = [row, ...status.history.filter((h) => h.period !== period)];
    if (report.status === "DRAFT") {
      status = { ...status, history, hasDraft: true };
    } else {
      const previous = status.latest?.rag ?? null;
      const change = Object.fromEntries(
        (Object.keys(rag) as (keyof RagSet)[]).map((k) => {
          const before = previous?.[k] ?? null;
          return [k, !previous ? "FIRST" : rank(rag[k]) > rank(before) ? "BETTER" : rank(rag[k]) < rank(before) ? "WORSE" : "SAME"];
        }),
      ) as Record<RagDimension, RagChange>;
      const eac = report.form.eac ?? suggestion.suggestedEac;
      status = {
        ...status,
        history,
        hasDraft: false,
        publishedCount: status.publishedCount + 1,
        latest: {
          period,
          publishedAt: report.at,
          periodStart: suggestion.periodStart,
          periodEnd: suggestion.periodEnd,
          rag,
          change,
          progress: { planned: suggestion.plannedProgress, actual: suggestion.actualProgress, pointsBehind: suggestion.plannedProgress - suggestion.actualProgress },
          cost: {
            actual: suggestion.actualCost,
            estimateAtCompletion: eac,
            approvedBudget: suggestion.approvedBudget,
            over: eac - suggestion.approvedBudget,
            overRatio: suggestion.approvedBudget ? (eac - suggestion.approvedBudget) / suggestion.approvedBudget : 0,
          },
          attention: status.latest?.attention ?? [],
          summary: report.form.summary,
          achievements: report.form.achievements,
          nextPriorities: report.form.nextPriorities,
          rationale: report.form.rationale || null,
        },
      };
    }
  }
  if (benefits.length) {
    const byId = new Map(benefits.map((b) => [b.benefitId, b]));
    status = {
      ...status,
      benefits: status.benefits.map((b) => {
        const saved = byId.get(b.id);
        if (!saved) return b;
        return { ...b, actual: saved.actual, note: saved.note, measuredAt: saved.at, achievedRatio: b.target ? saved.actual / b.target : null };
      }),
    };
  }
  return status;
}
