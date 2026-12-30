import { FinanceFlow } from "./finance-panels";
import { financeChecks } from "./finance-quality";
import { financeExample } from "./finance-data";
import { useDecisionTime } from "./approval-trail";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Button } from "@mantine/core";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { CheckProgress } from "@/components/shared/display/check-progress";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { DecisionForm } from "@/components/shared/forms/decision-form";
import { DecisionRecord, GateRecord, heading, panel } from "./review-components";
import { gateDetails } from "./gate-details";
import { GateFinancials } from "./gate-financials";
import type { ReviewRequest } from "./review-queue";
import type { OwnerDecision } from "./workflow";

const gateNumber = { businessOwner: 1, finance: 2, board: 3 };

function FinanceHistoryRow({ gate, reviewer, status, decision }: {
  gate: "businessOwner" | "finance" | "board";
  reviewer: string;
  status: string;
  decision?: ReviewRequest["boardDecision"];
}) {
  const b = useTranslations("businessCases");
  const decisionTime = useDecisionTime();
  return (
    <div className="space-y-1">
      <h4 className="font-medium">{b("gateName", { number: gateNumber[gate], name: b(gate) })}</h4>
      <p className="text-muted-foreground">
        {reviewer} · {status}
        {decision && <> · <time dateTime={new Date(decision.at).toISOString()}>
          {decisionTime(decision.at)}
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
  const fmt = useFormatter();
  const report = finance ? financeExample(item) : undefined;
  const assigned = report?.reviewer ?? reviewer;
  const [comment, setComment] = useState("");
  const [result, setResult] = useState<OwnerDecision["result"]>();
  const [failed, setFailed] = useState(false);
  const { form } = item;
  const decision = board ? item.boardDecision : finance ? item.financeDecision : item.ownerDecision;
  const checks = finance ? financeChecks(item) : undefined;
  const unmet = checks?.filter(check => !check.ok).length ?? 0;
  const gate = board ? "board" : finance ? "finance" : "businessOwner";
  const missing = !result ? t("chooseDecision")
    : result === "approved" ? unmet ? t("needCriteria", { count: unmet }) : undefined
    : comment.trim() ? undefined : t("needReturnReason");
  const now = useNow({ updateInterval: 60000 });
  const { due, mock } = gateDetails(item, finance, board);
  const overdue = (finance || board) && !decision && +due < now.getTime();
  const year = new Date(item.submittedAt).getFullYear();
  const round = t("roundLabel", { number: item.round ?? 1 });
  const history = [
    ["businessOwner", item.ownerDecision], ["finance", item.financeDecision], ["board", item.boardDecision],
  ] as const;
  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(300px,22%)]">
      <div className="flex min-w-0 flex-col gap-5 [&>:last-child:not(a)]:grow">
        <section className={panel + " space-y-3 wrap-anywhere"}>
          <h1 className="text-page-title font-semibold">{form.name}</h1>
          <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            {([
              [d("code"), item.code],
              [d("version"), d("revision", { number: item.revision })],
              [t("owner"), form.owner],
              [b("sponsor"), form.sponsor || "—"],
              [t("planning"), `${year}–${year + 4}`],
            ] as const).map(([label, value]) => (
              <div key={label} className="flex gap-2 whitespace-nowrap">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          {(finance || board) && item.plan.simulated && <FinanceFlow item={item} board={board} />}
        </section>
        <GateFinancials item={item} checks={checks} boardReviewer={board ? assigned : undefined} />
        {!finance && !board && !mock && <Button
          component={Link}
          href={"/business-cases/" + encodeURIComponent(item.code) + "?version=" + item.revision + "&from=owner"}
          variant="default"
        >{b("viewLocked")}</Button>}
      </div>
      <aside className={panel}>
        <div className="space-y-6 text-sm wrap-anywhere xl:sticky xl:top-5">
          <section className="space-y-3">
            <h2 className={heading}>{decision ? t("ownerRecord") : b("gateName", { number: gateNumber[gate], name: b(gate) })}</h2>
            <dl className="grid grid-cols-[auto_1fr] items-center gap-2 text-muted-foreground [&_dd]:text-right [&_dd]:font-medium [&_dd]:text-foreground">
              <dt>{d("status")}</dt>
              <dd><StatusBadge tone={overdue ? "danger" : !decision || decision.result === "approved" || decision.result === "approvedWithConditions" ? "neutral" : "danger"}
                label={t(overdue ? "overdue" : decision?.result ?? "pendingStatus")} /></dd>
              <dt>{t("reviewer")}</dt><dd>{decision?.reviewer ?? assigned}</dd>
              <dt>{t("dueDate")}</dt><dd>{fmt.dateTime(due, { day: "2-digit", month: "2-digit", year: "numeric" })}</dd>
              <dt>{t("round")}</dt><dd>{round}</dd>
            </dl>
          </section>
          {decision ? <section>
            <h3 className="mb-1 font-medium">{t(board ? "rationale" : "ownerNotes")}</h3>
            <p className="whitespace-pre-wrap">{decision.comment || "—"}</p>
          </section> : board ? boardActions : <DecisionForm
            title={t("ownerTitle")}
            before={checks && <CheckProgress label={t("qualityProgress", { count: checks.length - unmet, total: checks.length })} value={checks.length - unmet} max={checks.length} />}
            options={[{ value: "approved", label: t("approve") }, { value: "returned", label: t("sendBack") }]}
            value={result}
            onChange={value => { setResult(value); setFailed(false); }}
            comment={comment}
            onCommentChange={value => { setComment(value); setFailed(false); }}
            commentLabel={t(result === "returned" ? "returnReason" : "optionalComment")}
            commentRequired={result === "returned"}
            missing={missing}
            outcome={t(result === "returned" ? "backToOwner" : finance ? "boardNext" : "financeNext")}
            error={failed ? t("failed") : undefined}
            submitLabel={t("archSubmit")}
            onSubmit={() => { if (result) setFailed(!submit(result, comment.trim())); }}
          />}
          {fullCase && <Button component={Link} href={fullCase} variant="subtle" className="whitespace-normal" fullWidth>{t("fullCase")}</Button>}
          <section className="divide-y [&>div]:py-3">
            <h3 className="pb-2 font-semibold">{t("ownerHistory")}</h3>
            {item.decision && <div><h4 className="font-medium">{b("architecture")}</h4><DecisionRecord decision={item.decision} /></div>}
            {history.map(([gate, entry]) => entry && (finance || board
              ? <FinanceHistoryRow key={gate} gate={gate} reviewer={entry.reviewer} status={t(entry.result)} decision={entry} />
              : <GateRecord key={gate} gate={gate} decision={entry} />))}
            {finance && report?.cancelled?.map((name, i) => <FinanceHistoryRow key={i} gate="board" reviewer={name} status={t("cancelledTask")} />)}
            {!item.decision && !history.some(([, entry]) => entry) && !report?.cancelled?.length && <p className="pt-3 text-muted-foreground">{b("noHistory")}</p>}
          </section>
        </div>
      </aside>
    </div>
  );
}
