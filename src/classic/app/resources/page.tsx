"use client";

import { useState } from "react";
import { NoAccess } from "@/classic/components/no-access";
import { ResourceDashboard } from "@/classic/features/resources/resource-dashboard-screen";
import { applyDashboardReleases } from "@/features/resources/decisions";
import { buildDemoDashboard, THIS_MONDAY } from "@/features/resources/demo";
import { useImports, useReleases } from "@/features/resources/mutations";
import { reportTotals } from "@/features/resources/people-import";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

export default function ResourcesPage() {
  const { data: me } = useMe();
  const [week, setWeek] = useState(THIS_MONDAY);
  const { releases, release } = useReleases();
  const { imports, record } = useImports();
  if (!can(me, "resources.read")) return <NoAccess />;

  // shortcut: sample data plus this session's releases until ppm-api exposes GET /resources/dashboard?week=
  const writable = !!releases && can(me, "resources.decide");
  const canImport = !!imports && can(me, "resources.import");
  return (
    <ResourceDashboard
      data={applyDashboardReleases(buildDemoDashboard(week), releases ?? [])}
      onWeekChange={setWeek}
      onRelease={writable ? (person, projectCode) => release({ person, projectCode, at: new Date().toISOString() }) : undefined}
      imports={imports ?? []}
      onImport={
        canImport
          ? (file, report) => record({ id: crypto.randomUUID(), fileName: file.name, size: file.size, by: me?.user.name ?? "", at: new Date().toISOString(), ...reportTotals(report) })
          : undefined
      }
    />
  );
}
