"use client";

import { useState } from "react";
import { reviewStatus } from "@/features/approvals/review-state";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "@/classic/i18n";
import { ArrowLeft } from "lucide-react";
import { NoAccess } from "@/classic/components/no-access";
import { Button } from "@/classic/components/ui/button";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";
import type { Demand } from "@/features/demands/model";
import { useCases } from "@/features/business-cases/use-cases";
import { ApprovalQueue, requestKey, type ReviewRequest } from "./approval-queue";
import { BoardActions, PortfolioDecisions } from "./board-actions";
import { boardHistory } from "@/features/approvals/board-demo";
import { financeHistory } from "@/features/approvals/finance-demo";
import { gates, reviewQueue, type Gate } from "@/features/approvals/review-queue";
import { GateDetail } from "./gate-detail";
import { ownerHistory } from "@/features/approvals/owner-demo";
import { BusinessCaseWizard } from "@/classic/features/business-cases/business-case-wizard";

export function GateScreen({ initial, gate }: { gate: Exclude<Gate, "architecture">; initial: Demand[] | null }) {
  const board = gate === "board";
  const finance = gate === "finance";
  const { permission } = gates[gate];
  const { data: me } = useMe();
  const { rows, drafts, decideBoard, decideGate } = useCases(initial);
  const params = useSearchParams();
  const t = useTranslations("approvals");
  const d = useTranslations("demands");
  const b = useTranslations("businessCases");
  const [message, setMessage] = useState("");
  if (!can(me, permission) || !can(me, "demand.read") || !can(me, "business-case.read")) return <NoAccess />;
  if (!initial) return <p>{d("unavailable")}</p>;
  if (!rows) return <p role="status">{t("loading")}</p>;

  const examples = board ? boardHistory : finance ? financeHistory : ownerHistory;
  const { waiting, reviewed } = reviewQueue(gate, rows, drafts, examples);

  function show(item?: ReviewRequest) {
    const url = new URL(window.location.href);
    if (item) {
      setMessage("");
      url.searchParams.set("case", requestKey(item));
      window.history.pushState(null, "", url);
    } else {
      url.searchParams.delete("case");
      window.history.replaceState(null, "", url);
    }
    document.querySelector("main")?.scrollTo(0, 0);
  }

  const key = params.get("case");
  if (!key) return <>
    <ApprovalQueue gate={gate} waiting={waiting} reviewed={reviewed} open={show} message={message} />
    {board && <PortfolioDecisions />}
  </>;
  const active = (params.get("history") === "1" ? reviewed : waiting).find((item) => requestKey(item) === key);
  const back = <Button variant="ghost" onClick={() => show()}><ArrowLeft />{t(board ? "boardBack" : finance ? "financeBack" : "ownerBack")}</Button>;
  if (!active) return <div>{back}<p role="alert">{b("missing")}</p></div>;
  const { form, code, revision } = active;
  const archived = examples.includes(active);
  const path = "/approvals/" + gate + "?case=" + encodeURIComponent(key) + "&history=1";
  if (archived && active.plan.simulated && params.get("full") === "1") {
    return <BusinessCaseWizard key={key} locked initial={form} initialPlan={active.plan}
      row={{ ...form, code, revision, created: active.submittedAt, status: reviewStatus(active) }}
      returnUrl={path} save={() => undefined} />;
  }
  const fullCase = archived ? active.plan.simulated ? path + "&full=1" : undefined
    : "/business-cases/" + encodeURIComponent(code) + "?version=" + revision + "&from=" + gate;
  function finish(message: string) {
    setMessage(form.name + " · " + message);
    show();
    return true;
  }
  return (
    <div className="min-w-0 space-y-4 pb-4">
      {back}
      <GateDetail key={key} item={active} finance={finance} board={board}
        fullCase={gate === "owner" && !archived ? undefined : fullCase}
        reviewer={me?.user.name ?? form.owner}
        boardActions={board && !active.boardDecision && <BoardActions submit={(result, comment) =>
          !!decideBoard(code, revision, result, comment) && finish(t(result))} />}
        submit={(result, comment) => {
          if (gate === "board" || !decideGate(gate, code, revision, result, comment)) return false;
          return finish(t(result) + " · " + t(result === "approved" ? finance ? "boardNext" : "financeNext" : "backToOwner"));
        }} />
    </div>
  );
}
