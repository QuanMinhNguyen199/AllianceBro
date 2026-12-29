import { bookedPercent, requestDays, type BookingRequestRecord } from "@/features/projects/booking-request";
import { demoProjectOverview } from "@/features/projects/demo";
import { buildDemoResources } from "@/features/projects/resource-demo";
import type { BookingRequest } from "./model";

// shortcut: demo bridge only. With ppm-api both screens read the same allocations, so a PM request is
// simply a pending row in GET /resources/bookings and this file goes away.

const DAY = 86_400_000;

export function fromProjectRequests(records: BookingRequestRecord[]): BookingRequest[] {
  return records.flatMap((r) => {
    const project = demoProjectOverview.projects.find((p) => p.code === r.code);
    const candidate = buildDemoResources(r.code, "FULL").candidates.find((c) => c.id === r.candidateId);
    if (!candidate) return [];
    const manDays = requestDays(r);
    return [
      {
        id: `pm-${r.id}`,
        person: candidate.person,
        role: r.role,
        manDays,
        estimatedCost: Math.round(manDays * candidate.dayRate),
        projectCode: r.code,
        projectName: project?.name ?? r.code,
        allocation: r.allocation,
        from: r.from,
        to: r.to,
        weeks: Math.max(1, Math.ceil((Date.parse(r.to) - Date.parse(r.from) + DAY) / (7 * DAY))),
        requestedAt: r.at.slice(0, 10),
        peakLoad: bookedPercent(candidate, r.from, r.to),
        remainingBudget: project ? project.approvedBudget - project.actualSpend : null,
      },
    ];
  });
}
