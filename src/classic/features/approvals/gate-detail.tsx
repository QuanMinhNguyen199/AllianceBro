import { FinanceFlow } from "./finance-panels";
import { financeChecks } from "@/features/approvals/finance-quality";
import { financeExample } from "@/features/approvals/finance-data";
import { decisionTime } from "./approval-trail";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, Undo2 } from "lucide-react";
import { useNow, useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { Textarea } from "@/classic/components/ui/textarea";
import { StatusBadge } from "@/classic/components/shared/display/status-badge";
import { DecisionRecord, GateRecord, heading, panel } from "./review-components";
import { gateDetails } from "@/features/approvals/gate-details";
import { GateFinancials } from "./gate-financials";
import type { ReviewRequest } from "@/features/approvals/review-queue";
import type { OwnerDecision } from "@/features/approvals/workflow";


function FinanceHistoryRow({ gate, reviewer, status, decision }: {
  gate: "businessOwner" | "finance" | "board";
  reviewer: string;
  status: string;
  decision?: ReviewRequest["boardDecision"];
}) {
  const b = useTranslations("businessCases");
  const number = { businessOwner: 1, finance: 2, board: 3 }[gate];
  return (
    <div className="space-y-1">
      <h4 className="font-medium">{b("gateName", { number, name: b(gate) })}</h4>
      <p className="text-muted-foreground">
        {reviewer} · {status}
        {decision && <> · <time dateTime={new Date(decision.at).toISOString()}>
          {decisionTime.format(decision.at).replace(", ", " ")}
        </time></>}
      </p>
      {decision?.comment && <p className="rounded-md bg-muted p-2 whitespace-pre-wrap">{decision.comment}</p>}
    </div>
  );
}

export function GateDetail({ item, reviewer, submit, finance = false, board = false, boardActions, fullCase }: {
  finance?: boolean;
  board?: boolean;
  boardActions?: ReactNode;
  fullCase?: string;
  item: ReviewRequest;
  reviewer: string;
  submit: (result: OwnerDecision["result"], comment: string) => boolean;
}) {
  const t = useTranslations("approvals");
  const b = useTranslations("businessCases");
  const d = useTranslations("demands");
  const report = finance ? financeExample(item) : undefined;
  const assigned = report?.reviewer ?? reviewer;
  const [comment, setComment] = useState("");
  const [failed, setFailed] = useState(false);
  const { form } = item;
  const decision = board ? item.boardDecision : finance ? item.financeDecision : item.ownerDecision;
  const checks = finance ? financeChecks(item) : undefined;
  const blocked = checks?.some(check => !check.ok);
  const now = useNow({ updateInterval: 60000 });
  const { due, mock } = gateDetails(item, finance, board);
  const overdue = (finance || board) && !decision && +due < now.getTime();
  const year = new Date(item.submittedAt).getFullYear();
  const round = t("roundLabel", { number: item.round ?? 1 });
  const history = [
    ["businessOwner", item.ownerDecision], ["finance", item.financeDecision], ["board", item.boardDecision],
  ] as const;
  return (
    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(300px,22%)]">
      <div className="min-w-0 space-y-5">
        <section className={panel + " space-y-3 wrap-anywhere"}>
          <h1 className="text-xl font-semibold">{form.name}</h1>
          <div className="flex flex-wrap gap-2">
            <StatusBadge tone="info" label={d("revision", { number: item.revision })} />
            <StatusBadge label={item.code} />
            <StatusBadge label={round} />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground [&_strong]:text-foreground">
            <span>{t("owner")} · <strong>{form.owner}</strong></span>
            <span>{b("sponsor")} · <strong>{form.sponsor || "—"}</strong></span>
            <span>{b("currency")} · <strong>{form.currency}</strong></span>
            <span>{t("planning")} · <strong>{year}–{year + 4}</strong></span>
          </div>
          {(finance || board) && item.plan.simulated && <FinanceFlow item={item} board={board} />}
        </section>
        <GateFinancials item={item} checks={checks} boardReviewer={board ? assigned : undefined} />
        {!finance && !board && !mock && <Button asChild variant="outline">
          <Link href={"/business-cases/" + encodeURIComponent(item.code) + "?version=" + item.revision + "&from=owner"}>{b("viewLocked")}</Link>
        </Button>}
      </div>
      <aside className={panel + " space-y-6 text-sm wrap-anywhere xl:sticky xl:top-4"}>
        <section className="space-y-3">
          <h2 className={heading}>{t(decision ? "ownerRecord" : board ? "investmentDecision" : "ownerTitle")}</h2>
          <dl className="grid grid-cols-[auto_1fr] items-center gap-2 text-muted-foreground [&_dd]:text-right [&_dd]:font-medium [&_dd]:text-foreground">
            <dt>{d("status")}</dt>
            <dd><StatusBadge tone={overdue ? "danger" : !decision ? "warning" : decision.result === "approved" ? "success" : decision.result === "approvedWithConditions" ? "info" : "danger"}
              label={t(overdue ? "overdue" : decision?.result ?? "pendingStatus")} /></dd>
            <dt>{t("reviewer")}</dt><dd>{decision?.reviewer ?? assigned}</dd>
            <dt>{t("dueDate")}</dt><dd>{new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh" }).format(due)}</dd>
            <dt>{t("round")}</dt><dd>{round}</dd>
          </dl>
        </section>
        {decision ? <section>
          <h3 className="mb-1 font-medium">{t(board ? "rationale" : "ownerNotes")}</h3>
          <p className="whitespace-pre-wrap">{decision.comment || "—"}</p>
        </section> : board ? boardActions : <section className="space-y-2">
          <label className="block space-y-1 font-medium">
            <span>{t("ownerComment")}</span>
            <Textarea className="min-h-28 font-normal" value={comment} placeholder={t("ownerHint")}
              onChange={e => { setComment(e.target.value); setFailed(false); }} />
          </label>
          <p className="text-muted-foreground">{t(finance ? blocked ? "financeBlocked" : "financeReady" : "ownerHelp")}</p>
          <Button disabled={blocked} className="w-full" onClick={() => setFailed(!submit("approved", comment.trim()))}>
            <Check />{t("approve")}
          </Button>
          <Button className="w-full" disabled={!comment.trim()} variant="outline" onClick={() => setFailed(!submit("returned", comment.trim()))}>
            <Undo2 />{t("sendBack")}
          </Button>
          {failed && <p role="alert" className="text-danger">{t("failed")}</p>}
        </section>}
        {fullCase && <Button asChild variant="ghost" className="w-full whitespace-normal text-primary"><Link href={fullCase}>{t("fullCase")}</Link></Button>}
        <section className="divide-y [&>div]:py-3">
          <h3 className="pb-2 font-semibold">{t("ownerHistory")}</h3>
          {item.decision && <div><h4 className="font-medium">{b("architecture")}</h4><DecisionRecord decision={item.decision} /></div>}
          {history.map(([gate, entry]) => entry && (finance || board
            ? <FinanceHistoryRow key={gate} gate={gate} reviewer={entry.reviewer} status={t(entry.result)} decision={entry} />
            : <GateRecord key={gate} gate={gate} decision={entry} />))}
          {(finance || board) && !decision && <FinanceHistoryRow gate={board ? "board" : "finance"} reviewer={assigned} status={t("pendingStatus")} />}
          {finance && report?.cancelled?.map((name, i) => <FinanceHistoryRow key={i} gate="board" reviewer={name} status={t("cancelledTask")} />)}
          {!finance && !board && !item.decision && !decision && <p className="pt-3 text-muted-foreground">{b("noHistory")}</p>}
        </section>
      </aside>
    </div>
  );
}
