"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/feedback/confirm-dialog";
import type { InboxRow } from "@/features/demands/model";
import { nextStep } from "@/features/demands/next-step";
import { CaseHeader, Facts } from "@/features/business-cases/case-header";
import { caseUrl, type SavedDraft } from "@/features/business-cases/model";
import { cn } from "@/lib/utils";
import { reviewState } from "./review-state";
import { submission } from "./demo";
import { ReviewHistory, ReviewProgress, panel, heading } from "./review-components";

const timingTones = { muted: "", warning: "font-medium text-warning", danger: "font-medium text-danger" };

export function ReviewStatus({ row, saved, revise, canReview, canApprove, canFinance, canBoard, funding }: {
  row: InboxRow; saved?: SavedDraft; revise?: () => boolean; canReview: boolean; canApprove: boolean; canFinance: boolean; canBoard: boolean; funding: boolean;
}) {
  const t = useTranslations("approvals");
  const b = useTranslations("businessCases");
  const d = useTranslations("demands");
  const fmt = useFormatter();
  const params = useSearchParams();
  const router = useRouter();
  const now = useNow({ updateInterval: 60_000 }).getTime();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState(false);
  const returned = row.status === "Returned";
  const current = submission(row, saved);
  const board = current.boardDecision;
  const approved = row.status === "Validated";
  const gate = reviewState(current).current;
  const step = nextStep(row, saved, now);
  const nextVersion = row.revision + 1;
  const request = encodeURIComponent([row.code, row.revision, current.round ?? 1].join(":"));
  const href = (revision: number) => {
    const path = caseUrl(params, row.code);
    return path + (path.includes("?") ? "&" : "?") + "version=" + revision;
  };
  // The one action that moves this case forward, if this person may take it.
  const review = returned || !gate ? undefined
    : gate === "architecture" ? canReview && "/approvals/architecture?case=" + encodeURIComponent(row.code)
    : gate === "businessOwner" ? canApprove && "/approvals/owner?case=" + request
    : gate === "finance" ? canFinance && "/approvals/finance?case=" + request
    : canBoard && !board && "/approvals/board?case=" + request;
  const waiting = step?.kind === "review" && (
    <span className={cn("whitespace-nowrap", timingTones[step.tone])}>
      {step.overdueDays === undefined ? d("next.waiting", { days: step.waitingDays }) : d("next.overdue", { days: step.overdueDays })}
    </span>
  );

  return (
    <div className="space-y-5">
      <CaseHeader row={row}>
        <Button asChild variant="outline" className="bg-card"><Link href={href(row.revision)}><Eye aria-hidden />{b("viewCase")}</Link></Button>
        {returned && revise && <Button onClick={() => setConfirm(true)}>{b("createRevision", { version: nextVersion })}</Button>}
        {review && <Button asChild><Link href={review}>{b("openGate")}</Link></Button>}
        {approved && funding && <Button asChild><Link href="/finance/funding">{b("funding")}</Link></Button>}
      </CaseHeader>
      {error && <p role="alert" className="text-sm text-danger">{t("failed")}</p>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ReviewProgress version={current} waiting={waiting || undefined} />
        <section className={panel}>
          <h2 className={heading + " mb-2"}>{b("summary")}</h2>
          <Facts rows={[
            [d("owner"), current.form.owner],
            [b("sponsor"), current.form.sponsor || "—"],
            [b("portfolio"), current.form.portfolio],
            [b("currency"), current.form.currency],
            [t("sent"), fmt.dateTime(current.submittedAt, { day: "2-digit", month: "2-digit", year: "numeric" })],
          ]} />
        </section>
      </div>
      {!!saved?.history?.length && <ReviewHistory versions={saved.history.slice().reverse()} href={href} />}
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title={b("createRevision", { version: nextVersion })}
        description={t("revisionNote")} onConfirm={() => {
          setConfirm(false);
          if (!revise?.()) return setError(true);
          router.replace(caseUrl(params, row.code, "intake"));
        }} />
    </div>
  );
}
