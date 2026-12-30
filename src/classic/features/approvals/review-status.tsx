"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "@/classic/i18n";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/classic/components/ui/button";
import { ConfirmDialog } from "@/classic/components/shared/feedback/confirm-dialog";
import type { InboxRow } from "@/features/demands/model";
import { caseUrl, inboxUrl, type SavedDraft } from "@/features/business-cases/model";
import { StatusBadge } from "@/classic/components/shared/display/status-badge";
import { statusTone } from "@/features/demands/status-tone";
import { reviewState } from "@/features/approvals/review-state";
import { submission } from "@/features/approvals/demo";
import { ReviewHistory, ReviewProgress, panel, heading } from "./review-components";

export function ReviewStatus({ row, saved, revise, canReview, canApprove, canFinance, canBoard, funding }: {
  row: InboxRow; saved?: SavedDraft; revise?: () => boolean; canReview: boolean; canApprove: boolean; canFinance: boolean; canBoard: boolean; funding: boolean;
}) {
  const t = useTranslations("approvals");
  const b = useTranslations("businessCases");
  const d = useTranslations("demands");
  const params = useSearchParams();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState(false);
  const returned = row.status === "Returned";
  const current = submission(row, saved);
  const board = current.boardDecision;
  const approved = row.status === "Validated";
  const gate = reviewState(current).current;
  const nextVersion = row.revision + 1;
  const href = (revision: number) => {
    const path = caseUrl(params, row.code);
    return path + (path.includes("?") ? "&" : "?") + "version=" + revision;
  };
  return (
    <div className="space-y-4 pb-4">
      <header>
        <h1 className="text-2xl font-semibold wrap-anywhere">{row.name}</h1>
        <div className="mt-2 flex flex-wrap gap-2 text-sm text-muted-foreground">
          <StatusBadge tone={statusTone[row.status]} label={d(row.status)} />
          {row.code} · {d("revision", { number: row.revision })} · {b("locked")}
        </div>
      </header>
      <section className={"rounded-lg border p-5 " + (returned ? "border-warning-border bg-warning-subtle" : "border-selected-border bg-selected")}>
        <h2 className={heading}>{board ? t(board.result) : returned ? t("returnReason") : gate ? b("reviewer") + " · " + b(gate) : d(row.status)}</h2>
        {board ? <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{board.comment}</p> : returned ? <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{current.financeDecision?.comment ?? current.ownerDecision?.comment ?? current.decision?.comment}</p> :
          <p className="mt-2">{current.financeDecision ? t("boardNext") : current.ownerDecision ? t("financeNext") : current.plan.skipArchitecture ? b("skipArchitecture") : current.decision ? t("nextGate") : t("intro")}</p>}
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <ReviewProgress {...current} />
        <section className={panel + " space-y-4"}>
          <h2 className={heading}>{returned ? b("revision") : b("summary")}</h2>
          <p>{d("owner")} · {current.form.owner}</p>
          <p>{b("sponsor")} · {current.form.sponsor}</p>
          <p>{current.form.portfolio} · {current.form.currency}</p>
          {returned && <p className="text-sm text-muted-foreground">{b("copy", { version: nextVersion })}</p>}
          {returned && revise && <Button onClick={() => setConfirm(true)}>{b("createRevision", { version: nextVersion })}</Button>}
          {canReview && gate === "architecture" && <Button asChild><Link href={"/approvals/architecture?case=" + encodeURIComponent(row.code)}>{b("architecture")}</Link></Button>}
          {canApprove && !returned && gate === "businessOwner" && <Button asChild>
            <Link href={"/approvals/owner?case=" + encodeURIComponent([row.code, row.revision, current.round ?? 1].join(":"))}>{b("businessOwner")}</Link>
          </Button>}
          {canFinance && !returned && gate === "finance" && <Button asChild>
            <Link href={"/approvals/finance?case=" + encodeURIComponent([row.code, row.revision, current.round ?? 1].join(":"))}>{b("finance")}</Link>
          </Button>}
          {canBoard && !board && !returned && gate === "board" && <Button asChild>
            <Link href={"/approvals/board?case=" + encodeURIComponent([row.code, row.revision, current.round ?? 1].join(":"))}>{b("board")}</Link>
          </Button>}
          {approved && funding && <Button asChild><Link href="/finance/funding">{b("funding")}</Link></Button>}
          {error && <p role="alert" className="text-danger">{t("failed")}</p>}
        </section>
      </div>
      <ReviewHistory versions={[current, ...(saved?.history ?? []).slice().reverse()]} href={href} />
      <Button asChild variant="outline"><Link href={inboxUrl(params)}><ArrowLeft />{b("inbox")}</Link></Button>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title={b("createRevision", { version: nextVersion })}
        description={t("revisionNote")} onConfirm={() => {
          setConfirm(false);
          if (!revise?.()) return setError(true);
          router.replace(caseUrl(params, row.code, "intake"));
        }} />
    </div>
  );
}
