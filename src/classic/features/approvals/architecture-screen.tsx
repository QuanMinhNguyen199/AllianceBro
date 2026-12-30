"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "@/classic/i18n";
import { ArrowLeft } from "lucide-react";
import { ApprovalQueue, requestKey, type ReviewRequest } from "./approval-queue";
import { Button } from "@/classic/components/ui/button";
import { NoAccess } from "@/classic/components/no-access";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";
import type { Demand } from "@/features/demands/model";
import { useCases } from "@/features/business-cases/use-cases";
import { ArchitectureDetails } from "./architecture-details";
import { architectureExample } from "@/features/approvals/architecture-demo";
import { reviewQueue } from "@/features/approvals/review-queue";
import { ArchitectureDecision } from "./architecture-decision";
import { DecisionRecord, panel } from "./review-components";

export function ArchitectureScreen({ initial }: { initial: Demand[] | null }) {
  const { data: me } = useMe();
  const t = useTranslations("approvals");
  const b = useTranslations("businessCases");
  const d = useTranslations("demands");
  const { rows, drafts, decide } = useCases(initial);
  const params = useSearchParams();
  const code = params.get("case");
  const revision = params.get("revision");
  const round = params.get("round");
  const history = params.get("history") === "1";
  const [message, setMessage] = useState("");
  if (!me || !can(me, "architecture.review") || !can(me, "demand.read") || !can(me, "business-case.read")) return <NoAccess />;
  if (!initial) return <p>{d("unavailable")}</p>;
  if (!rows) return <p role="status">{t("loading")}</p>;

  const { waiting, reviewed } = reviewQueue("architecture", rows, drafts, [architectureExample]);
  const active = (history ? reviewed : waiting).find((item) =>
    item.code === code && (!revision || item.revision === Number(revision)) && (!round || (item.round ?? 1) === Number(round)));

  function show(item?: ReviewRequest) {
    const url = new URL(window.location.href);
    if (item) {
      url.searchParams.set("case", item.code);
      url.searchParams.set("round", String(item.round ?? 1));
      url.searchParams.set("revision", String(item.revision));
      setMessage("");
      window.history.pushState(null, "", url);
    } else {
      url.searchParams.delete("case");
      url.searchParams.delete("round");
      url.searchParams.delete("revision");
      window.history.replaceState(null, "", url);
    }
    document.querySelector("main")?.scrollTo(0, 0);
  }

  if (!code) return (
    <ApprovalQueue gate="architecture" waiting={waiting} reviewed={reviewed} open={show} message={message} />
  );
  const back = <Button variant="ghost" className="text-primary" onClick={() => show()}><ArrowLeft />{t("back")}</Button>;
  if (!active) return <div className="space-y-4">{back}<p role="alert">{b("missing")}</p></div>;

  const title = active.form.name + " · V" + active.revision;
  const reviewer = active.decision?.reviewer ?? me.user.name;
  const details = <ArchitectureDetails key={requestKey(active)} item={active} reviewer={reviewer} />;
  return (
    <div className="min-w-0 space-y-4 pb-4">
      {back}
      {active.decision ? <>{details}{active !== architectureExample && <section className={panel}><DecisionRecord decision={active.decision} /></section>}</> :
        <ArchitectureDecision key={requestKey(active)} reviewer={reviewer} round={active.round ?? 1} onSubmit={(input) => {
          if (!decide(active.code, active.revision, input)) return false;
          setMessage(title + " · " + t(input.result) + " · " + t(input.result === "return" ? "backToOwner" : "nextGate"));
          show();
          return true;
        }}>{details}</ArchitectureDecision>}
      {active !== architectureExample && <Button asChild variant="outline">
        <Link href={"/business-cases/" + encodeURIComponent(active.code) + "?version=" + active.revision + "&from=architecture"}>{b("viewLocked")}</Link>
      </Button>}
    </div>
  );
}
