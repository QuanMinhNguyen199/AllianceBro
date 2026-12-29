import { demoProjectOverview } from "./demo";
import type { Level, ProjectRisks, RaidChange, RaidItem, TaskImpact } from "./risk-model";

// Sample RAID data for UI review until ppm-api exposes the risks and issues endpoints. buildDemoRisks
// also applies this session's changes the way the API would (keys, scores, status, escalation).

const value: Record<Level, number> = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };
const levelOf = (score: number): Level => (score >= 16 ? "CRITICAL" : score >= 9 ? "HIGH" : score >= 4 ? "MEDIUM" : "LOW");

type Seed = Omit<RaidItem, "id" | "key" | "score" | "scoreLevel" | "escalatedAt" | "description" | "raisedOn" | "impactArea" | "cause" | "boardExplanation">;

const seeds: Seed[] = [
  { type: "RISK", title: "Nhà cung cấp cloud chậm bàn giao môi trường", owner: "Lê Minh Cường", status: "OPEN", likelihood: "HIGH", severity: "CRITICAL", response: "MITIGATE", resolutionPlan: "Thuê môi trường tạm từ đối tác dự phòng", dueDate: "2026-12-15", overdue: true, escalated: true, affected: [{ task: "Tích hợp hệ thống", kind: "BLOCKED" }] },
  { type: "RISK", title: "Thiếu kiến trúc sư tích hợp", owner: "Nguyễn Văn An", status: "MITIGATING", likelihood: "MEDIUM", severity: "HIGH", response: "TRANSFER", resolutionPlan: "Đặt dịch vụ tư vấn ngoài", dueDate: "2027-01-10", overdue: false, escalated: false, affected: [{ task: "Thiết kế giải pháp", kind: "DELAYED" }] },
  { type: "RISK", title: "Thay đổi quy định báo cáo", owner: null, status: "OPEN", likelihood: "LOW", severity: "HIGH", response: null, resolutionPlan: null, dueDate: null, overdue: false, escalated: false, affected: [] },
  { type: "RISK", title: "Người dùng chưa sẵn sàng UAT", owner: "Trần Thị Bình", status: "OPEN", likelihood: "MEDIUM", severity: "MEDIUM", response: "MITIGATE", resolutionPlan: "Tổ chức đào tạo sớm", dueDate: "2027-02-01", overdue: false, escalated: false, affected: [{ task: "UAT", kind: "AT_RISK" }] },
  { type: "RISK", title: "Biến động tỷ giá bản quyền", owner: "Trần Thị Bình", status: "CLOSED", likelihood: "LOW", severity: "MEDIUM", response: "ACCEPT", resolutionPlan: null, dueDate: "2026-10-01", overdue: false, escalated: false, affected: [] },
  { type: "ISSUE", title: "Dữ liệu nguồn chưa đủ chất lượng", owner: "Phạm Thu Dung", status: "OPEN", likelihood: "MEDIUM", severity: "HIGH", response: null, resolutionPlan: "Làm sạch dữ liệu trước khi chuyển đổi", dueDate: "2026-12-20", overdue: true, escalated: false, affected: [{ task: "Chuyển đổi dữ liệu", kind: "DELAYED" }] },
  { type: "ISSUE", title: "Lỗi kết nối API đối tác", owner: "Lê Minh Cường", status: "MITIGATING", likelihood: "MEDIUM", severity: "CRITICAL", response: null, resolutionPlan: "Làm việc với đối tác để sửa chứng chỉ", dueDate: "2027-01-05", overdue: false, escalated: true, affected: [{ task: "Tích hợp hệ thống", kind: "BLOCKED" }] },
  { type: "ISSUE", title: "Thiếu phòng họp đào tạo", owner: null, status: "CLOSED", likelihood: "MEDIUM", severity: "LOW", response: null, resolutionPlan: null, dueDate: null, overdue: false, escalated: false, affected: [] },
];

const PEOPLE = [
  { id: "u-an", name: "Nguyễn Văn An" },
  { id: "u-binh", name: "Trần Thị Bình" },
  { id: "u-cuong", name: "Lê Minh Cường" },
  { id: "u-dung", name: "Phạm Thu Dung" },
];

const OPEN_TASKS = [
  { id: "t-31", name: "Phát triển module lõi", wbs: "3.1" },
  { id: "t-32", name: "Tích hợp hệ thống", wbs: "3.2" },
  { id: "t-33", name: "Chuyển đổi dữ liệu", wbs: "3.3" },
  { id: "t-41", name: "Kiểm thử tích hợp", wbs: "4.1" },
  { id: "t-42", name: "UAT", wbs: "4.2" },
];

function applyChanges(items: RaidItem[], code: string, changes: RaidChange[], today: string): RaidItem[] {
  let list = items;
  // stored newest first; replay oldest first
  for (const change of [...changes].reverse()) {
    if (change.kind === "ADD") {
      const { input } = change;
      const prefix = input.type === "RISK" ? "R" : "I";
      const next = 1 + Math.max(0, ...list.filter((x) => x.type === input.type).map((x) => Number(x.key.split("-").pop()?.slice(1)) || 0));
      const likelihood = input.type === "RISK" ? input.likelihood : "MEDIUM";
      const score = value[likelihood] * value[input.severity];
      const kind = input.type === "RISK" ? "AT_RISK" : input.effect;
      list = [
        ...list,
        {
          id: change.id,
          key: `${code}-${prefix}${String(next).padStart(2, "0")}`,
          type: input.type,
          title: input.title.trim(),
          owner: PEOPLE.find((p) => p.id === input.ownerId)?.name ?? null,
          status: "OPEN",
          likelihood,
          severity: input.severity,
          score,
          scoreLevel: levelOf(score),
          response: input.type === "RISK" ? input.response : null,
          resolutionPlan: input.plan.trim() || null,
          dueDate: input.dueDate || null,
          overdue: !!input.dueDate && input.dueDate < today,
          escalated: false,
          escalatedAt: null,
          affected: OPEN_TASKS.filter((t) => input.taskIds.includes(t.id)).map((t) => ({ task: t.name, kind })),
          description: input.description.trim() || null,
          raisedOn: change.at,
          impactArea: input.impactArea,
          cause: "",
          boardExplanation: "",
        },
      ];
    } else {
      list = list.map((x) => {
        if (x.id !== change.id) return x;
        if (change.kind === "STATUS") return { ...x, status: change.status, overdue: change.status === "CLOSED" ? false : x.overdue };
        if (change.kind === "EXPLAIN") return { ...x, cause: change.cause, boardExplanation: change.explanation };
        return { ...x, cause: change.cause, boardExplanation: change.explanation, escalated: true, escalatedAt: change.at };
      });
    }
  }
  return list;
}

export function buildDemoRisks(code: string, changes: RaidChange[] = [], today = new Date().toISOString().slice(0, 10)): ProjectRisks {
  const project = demoProjectOverview.projects.find((p) => p.code === code);
  const count = project ? Math.min(seeds.length, Math.max(2, project.openRisks + 2)) : 0;
  let r = 0;
  let i = 0;
  const seeded: RaidItem[] = seeds.slice(0, count).map((s, n) => {
    const score = value[s.likelihood] * value[s.severity];
    const key = s.type === "RISK" ? `${code}-R${String(++r).padStart(2, "0")}` : `${code}-I${String(++i).padStart(2, "0")}`;
    return {
      ...s,
      id: `${code}-${n}`,
      key,
      score,
      scoreLevel: levelOf(score),
      escalatedAt: s.escalated ? "2026-12-18" : null,
      description: s.resolutionPlan ? `${s.title}. Ảnh hưởng tới tiến độ giai đoạn xây dựng.` : null,
      raisedOn: "2026-11-20",
      impactArea: s.type === "RISK" ? "SCHEDULE" : "QUALITY",
      cause: "",
      boardExplanation: s.escalated ? "Cần Board quyết định ngân sách cho phương án dự phòng." : "",
    };
  });
  const items = applyChanges(seeded, code, changes, today);
  const risks = items.filter((x) => x.type === "RISK" && x.status !== "CLOSED");
  const issues = items.filter((x) => x.type === "ISSUE");
  const impacts: TaskImpact[] = items
    .filter((x) => x.status !== "CLOSED")
    .flatMap((x) =>
      x.affected.map((a, k): TaskImpact => ({
        id: `${x.id}-${k}`,
        task: a.task,
        wbs: OPEN_TASKS.find((t) => t.name === a.task)?.wbs ?? "3.2",
        health: a.kind,
        origin: "DIRECT",
        sources: [x.key],
        impact: x.title,
      })),
    );
  if (count > 3) {
    impacts.push({ id: "ds", task: "Kiểm thử tích hợp", wbs: "4.1", health: "AT_RISK", origin: "DOWNSTREAM", sources: [`${code}-R01`], impact: "Phụ thuộc Tích hợp hệ thống" });
  }

  return {
    items,
    people: PEOPLE,
    openTasks: OPEN_TASKS,
    impacts,
    summary: {
      responseCoverage: risks.length ? risks.filter((x) => x.response).length / risks.length : 0,
      reviewsOverdue: risks.filter((x) => x.overdue).length,
      issueResolutionRate: issues.length ? issues.filter((x) => x.status === "CLOSED").length / issues.length : 0,
      resolutionOverdue: issues.filter((x) => x.overdue && x.status !== "CLOSED").length,
      deliveryImpact: { ON_TRACK: 6, AT_RISK: 2, DELAYED: 2, BLOCKED: 1 },
      impactDimensions: { SCHEDULE: 4, COST: 2, SCOPE: 1, QUALITY: 1, RESOURCE: 2, BENEFITS: 0 },
    },
  };
}
