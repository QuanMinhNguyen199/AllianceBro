"use client";

import { Suspense, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "@/classic/i18n";
import { NoAccess } from "@/classic/components/no-access";
import { LoadingState } from "@/classic/components/shared/feedback/loading-state";
import { KickoffScreen } from "@/classic/features/projects/kickoff-screen";
import { demoKickoffQueue } from "@/features/projects/lifecycle-demo";
import { applyKickoffs, type KickoffCandidate, type KickoffForm } from "@/features/projects/lifecycle-model";
import { useKickoffs } from "@/features/projects/mutations";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

export default function KickoffPage() {
  const { data: me } = useMe();
  if (!can(me, "projects.read")) return <NoAccess />;

  return (
    <Suspense fallback={<LoadingState variant="block" />}>
      <KickoffPageContent />
    </Suspense>
  );
}

function KickoffPageContent() {
  const t = useTranslations("projects.kickoff");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { data: me } = useMe();
  const { kickoffs, start } = useKickoffs();
  const [notice, setNotice] = useState<string | null>(null);

  // shortcut: sample data plus this session's kick-offs until ppm-api exposes GET /projects/kickoff-queue
  const data = applyKickoffs(demoKickoffQueue, kickoffs ?? []);
  const selectedId = params.get("project");

  function handleStart(candidate: KickoffCandidate, form: KickoffForm) {
    const ok = start({
      projectId: candidate.projectId,
      code: candidate.code,
      name: candidate.name,
      managerName: data.managers.find((m) => m.id === form.managerId)?.name ?? "",
      start: form.start,
      end: form.end,
      at: new Date().toISOString(),
    });
    if (!ok) return false;
    setNotice(t("done", { code: candidate.code }));
    router.replace(pathname, { scroll: false });
    return true;
  }

  return (
    <KickoffScreen
      data={data}
      selectedId={selectedId}
      onSelect={(projectId) => router.replace(`${pathname}?project=${encodeURIComponent(projectId)}`, { scroll: false })}
      onStart={kickoffs && can(me, "projects.kickoff") ? handleStart : undefined}
      notice={notice}
    />
  );
}
