"use client";

import { NoAccess } from "@/classic/components/no-access";
import { useBookingRequests } from "@/features/projects/mutations";
import { BookingRequests } from "@/classic/features/resources/booking-requests-screen";
import { applyDecisions, applyReleases } from "@/features/resources/decisions";
import { demoBookingQueue, THIS_MONDAY } from "@/features/resources/demo";
import { useBookingDecisions, useReleases } from "@/features/resources/mutations";
import { fromProjectRequests } from "@/features/resources/pm-requests";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

export default function BookingsPage() {
  const { data: me } = useMe();
  const { requests } = useBookingRequests();
  const { decisions, decide } = useBookingDecisions();
  const { releases, release } = useReleases();
  if (!can(me, "resources.read")) return <NoAccess />;

  // shortcut: sample data plus this session's PM requests, decisions and releases until ppm-api exposes GET /resources/bookings
  const now = () => new Date().toISOString();
  const queue = { ...demoBookingQueue, requests: [...demoBookingQueue.requests, ...fromProjectRequests(requests ?? [])] };
  const writable = !!decisions && !!releases && can(me, "resources.decide");
  return (
    <BookingRequests
      data={applyReleases(applyDecisions(queue, decisions ?? []), releases ?? [])}
      today={THIS_MONDAY}
      onDecide={writable ? (r, kind, allocation, reason) => decide({ requestId: r.id, kind, allocation, reason, at: now() }) : undefined}
      onRelease={writable ? (r) => release({ person: r.person, projectCode: r.projectCode, at: now() }) : undefined}
    />
  );
}
