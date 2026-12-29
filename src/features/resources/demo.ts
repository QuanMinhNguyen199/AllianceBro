import type { BookingQueue, PersonBooking, PersonLoad, ResourceDashboard } from "./model";

// Sample staffing data for UI review until ppm-api exposes the resource management endpoints.

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const mondayOf = (d: Date) => {
  const t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = new Date(t).getUTCDay();
  return t - ((dow + 6) % 7) * DAY;
};

export const THIS_MONDAY = iso(mondayOf(new Date()));
export const DEMO_WEEK_OPTIONS = Array.from({ length: 30 }, (_, i) => iso(Date.parse(THIS_MONDAY) + (i - 4) * 7 * DAY));

const PEOPLE: { id: string; name: string; role: string; external: boolean; capacity: number; base: number[]; pending: number }[] = [
  { id: "p1", name: "Lê Minh Cường", role: "Solution Architect", external: false, capacity: 100, base: [120, 120, 110, 100, 90], pending: 0 },
  { id: "p2", name: "Nguyễn Văn An", role: "Project Manager", external: false, capacity: 100, base: [90, 90, 90, 80, 80], pending: 0 },
  { id: "p3", name: "Phạm Thu Dung", role: "Developer", external: true, capacity: 100, base: [100, 100, 100, 100, 60], pending: 20 },
  { id: "p4", name: "Trần Thị Bình", role: "Business Analyst", external: false, capacity: 80, base: [60, 60, 40, 40, 40], pending: 0 },
  { id: "p5", name: "Hoàng Gia Huy", role: "Data Engineer", external: true, capacity: 100, base: [0, 0, 0, 60, 60], pending: 60 },
  { id: "p6", name: "Võ Thanh Hà", role: "Tester", external: false, capacity: 100, base: [40, 40, 50, 70, 70], pending: 0 },
  { id: "p7", name: "Đặng Quốc Bảo", role: "Developer", external: false, capacity: 100, base: [80, 80, 80, 0, 0], pending: 0 },
  { id: "p8", name: "Bùi Mai Linh", role: "Tester", external: false, capacity: 0, base: [30, 30, 0, 0, 0], pending: 0 },
];

export function buildDemoDashboard(weekStart: string): ResourceDashboard {
  const offset = Math.round((Date.parse(weekStart) - Date.parse(THIS_MONDAY)) / (7 * DAY));
  const weeks = Array.from({ length: 12 }, (_, i) => iso(Date.parse(weekStart) + i * 7 * DAY));
  const people: PersonLoad[] = PEOPLE.map((p) => {
    const w = weeks.map((_, i) => p.base[Math.min(p.base.length - 1, Math.max(0, Math.floor((i + offset) / 3)))] ?? 0);
    return { id: p.id, name: p.name, role: p.role, external: p.external, capacity: p.capacity, weeks: w, peak: Math.max(...w), pending: p.pending };
  });
  const capacity = people.reduce((s, p) => s + p.capacity, 0);
  const avg = people.reduce((s, p) => s + p.weeks.reduce((a, b) => a + b, 0) / 12, 0);
  const pending = people.reduce((s, p) => s + p.pending, 0);
  const over = people.filter((p) => p.capacity > 0 && p.peak > p.capacity);

  const bookings: PersonBooking[] = [
    { id: "b1", personId: "p1", projectCode: "PRJ-103", projectName: "Data platform giai đoạn 2", stoppedLifecycle: null, allocation: 70, from: "2026-06-01", to: "2027-03-26", status: "CONFIRMED", personDays: 150 },
    { id: "b2", personId: "p1", projectCode: "PRJ-101", projectName: "Nâng cấp CRM bán lẻ", stoppedLifecycle: null, allocation: 40, from: "2026-04-06", to: "2027-03-26", status: "CONFIRMED", personDays: 96 },
    { id: "b3", personId: "p1", projectCode: "PRJ-108", projectName: "Ứng dụng đại lý cũ", stoppedLifecycle: "STOPPED", allocation: 10, from: "2026-05-04", to: "2027-02-26", status: "CONFIRMED", personDays: 20 },
    { id: "b4", personId: "p3", projectCode: "PRJ-101", projectName: "Nâng cấp CRM bán lẻ", stoppedLifecycle: null, allocation: 100, from: "2026-08-03", to: "2027-04-30", status: "CONFIRMED", personDays: 190 },
    { id: "b5", personId: "p3", projectCode: "PRJ-110", projectName: "Báo cáo quản trị rủi ro", stoppedLifecycle: null, allocation: 20, from: "2027-01-11", to: "2027-03-05", status: "PENDING", personDays: 8 },
    { id: "b6", personId: "p5", projectCode: "PRJ-103", projectName: "Data platform giai đoạn 2", stoppedLifecycle: null, allocation: 60, from: "2027-01-04", to: "2027-04-30", status: "PENDING", personDays: 50 },
    { id: "b7", personId: "p7", projectCode: "PRJ-104", projectName: "Tự động hoá bồi thường", stoppedLifecycle: null, allocation: 80, from: "2026-09-07", to: "2027-01-15", status: "CONFIRMED", personDays: 70 },
  ];

  return {
    weekStart,
    weekOptions: DEMO_WEEK_OPTIONS,
    weeks,
    pendingRequests: 3,
    kpis: {
      capacityFte: capacity / 100,
      people: people.length,
      internal: people.filter((p) => !p.external).length,
      external: people.filter((p) => p.external).length,
      bookedFte: avg / 100,
      utilisation: capacity ? avg / capacity : 0,
      pendingFte: pending / 100,
      gapFte: 1.3,
      shortRoles: 2,
      emptyRoles: 1,
      overAllocated: over.length,
      spareThisWeek: people.filter((p) => p.capacity > 0 && p.weeks[0] <= 0.8 * p.capacity).length,
    },
    stoppedProjects: { codes: ["PRJ-108"], people: 1 },
    chart: { capacityFte: capacity / 100, confirmed: weeks.map((_, i) => people.reduce((s, p) => s + p.weeks[i], 0) / 100), pendingFte: pending / 100, unbookedFte: 0.8 },
    attention: [
      { kind: "OVERALLOCATED", text: `${over.map((p) => `${p.name} đạt đỉnh ${p.peak}% năng lực`).join("; ")}` },
      { kind: "ROLE_SHORTAGE", text: "Solution Architect thiếu 0,8 FTE; Data Engineer thiếu 0,5 FTE (chưa có ai trong vai trò)" },
      { kind: "RELEASE_REVIEW", text: "phân bổ trên dự án đã dừng hoặc đóng: PRJ-108" },
      { kind: "NO_CAPACITY", text: "Bùi Mai Linh được phân bổ trong khi năng lực là 0%" },
      { kind: "DECISION_DUE", text: "2 yêu cầu bắt đầu trong 14 ngày nhưng chưa được quyết định" },
      { kind: "ROLLING_OFF", text: "2 người kết thúc phân bổ trong 30 ngày tới" },
    ].filter((a) => a.kind !== "OVERALLOCATED" || over.length > 0) as ResourceDashboard["attention"],
    people,
    bookings,
    roles: [
      { role: "Data Engineer", people: 0, supply: 0, demand: 0.5, gap: -0.5, action: "SOURCE_EXTERNALLY" },
      { role: "Solution Architect", people: 1, supply: 1, demand: 1.8, gap: -0.8, action: "SHORT" },
      { role: "Developer", people: 2, supply: 2, demand: 2, gap: 0, action: "BALANCED" },
      { role: "Business Analyst", people: 1, supply: 0.8, demand: 0.5, gap: 0.3, action: "BALANCED" },
      { role: "Tester", people: 2, supply: 1, demand: 0.4, gap: 0.6, action: "SPARE" },
    ],
    rollingOff: [
      { id: "r1", person: "Đặng Quốc Bảo", projectCode: "PRJ-104", projectName: "Tự động hoá bồi thường", allocation: 80, ends: "2027-01-15" },
      { id: "r2", person: "Bùi Mai Linh", projectCode: "PRJ-102", projectName: "Cổng khách hàng doanh nghiệp", allocation: 30, ends: "2027-01-08" },
    ],
    exceptions: [
      ...over.map((p) => ({ id: `ov-${p.id}`, kind: "OVERALLOCATION" as const, subject: `${p.name} (${p.role})`, detail: `đỉnh ${p.peak}% năng lực` })),
      { id: "nc-p8", kind: "NO_CAPACITY", subject: "Bùi Mai Linh (Tester)", detail: "được phân bổ 30% trong khi năng lực là 0%" },
      { id: "rr-108", kind: "RELEASE_REVIEW", subject: "PRJ-108", detail: "1 người vẫn được phân bổ; dự án đã dừng" },
    ],
  };
}

export const demoBookingQueue: BookingQueue = {
  requests: [
    { id: "q1", person: "Phạm Thu Dung", role: "Developer", manDays: 8, estimatedCost: 4160, projectCode: "PRJ-110", projectName: "Báo cáo quản trị rủi ro", allocation: 20, from: "2027-01-11", to: "2027-03-05", weeks: 8, requestedAt: "2026-12-18", peakLoad: 100, remainingBudget: 52000 },
    { id: "q2", person: "Hoàng Gia Huy", role: "Data Engineer", manDays: 50, estimatedCost: 35000, projectCode: "PRJ-103", projectName: "Data platform giai đoạn 2", allocation: 60, from: "2027-01-04", to: "2027-04-30", weeks: 17, requestedAt: "2026-12-15", peakLoad: 0, remainingBudget: 21000 },
    { id: "q3", person: "Võ Thanh Hà", role: "Tester", manDays: 24, estimatedCost: 10800, projectCode: "PRJ-101", projectName: "Nâng cấp CRM bán lẻ", allocation: 50, from: "2027-02-01", to: "2027-04-23", weeks: 12, requestedAt: "2026-12-21", peakLoad: 70, remainingBudget: null },
  ],
  releases: [{ id: "rl1", person: "Lê Minh Cường", projectCode: "PRJ-108", allocation: 10, from: THIS_MONDAY, to: "2027-02-26", weeks: 9 }],
  history: [
    { id: "h1", decidedAt: "2026-12-19", person: "Phạm Thu Dung", projectCode: "PRJ-101", from: "2026-08-03", to: "2027-04-30", allocation: 100, outcome: "CONFIRMED", note: "" },
    { id: "h2", decidedAt: "2026-12-12", person: "Lê Minh Cường", projectCode: "PRJ-103", from: "2026-06-01", to: "2027-03-26", allocation: 70, outcome: "PARTIAL", note: "Đáp ứng một phần: 70% trên 90% yêu cầu (phần năng lực còn trống)." },
    { id: "h3", decidedAt: "2026-12-05", person: "Bùi Mai Linh", projectCode: "PRJ-110", from: "2027-01-04", to: "2027-02-26", allocation: 40, outcome: "DECLINED", note: "Đang nghỉ dài hạn, chưa có năng lực." },
    { id: "h4", decidedAt: "2026-11-28", person: "Đặng Quốc Bảo", projectCode: "PRJ-109", from: "2026-06-01", to: "2026-11-27", allocation: 50, outcome: "RELEASED", note: "Release sau khi đóng dự án." },
  ],
  outlookWeeks: Array.from({ length: 8 }, (_, i) => iso(Date.parse(THIS_MONDAY) + i * 7 * DAY)),
  outlook: [
    { person: "Phạm Thu Dung", confirmed: [100, 100, 100, 100, 100, 100, 100, 100], requested: [0, 20, 20, 20, 20, 20, 20, 20] },
    { person: "Hoàng Gia Huy", confirmed: [0, 0, 0, 0, 0, 0, 0, 0], requested: [0, 60, 60, 60, 60, 60, 60, 60] },
    { person: "Võ Thanh Hà", confirmed: [40, 40, 50, 70, 70, 70, 70, 70], requested: [0, 0, 0, 0, 0, 50, 50, 50] },
  ],
};
