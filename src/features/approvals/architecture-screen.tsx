"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@mantine/core";
import { ArrowLeft } from "lucide-react";
import { ApprovalQueue, requestKey, type ReviewRequest } from "./approval-queue";
import { PageSkeleton } from "@/components/shared/feedback/page-skeleton";
import { NoAccess } from "@/components/no-access";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";
import type { Demand } from "@/features/demands/model";
import { useCases } from "@/features/business-cases/use-cases";
import { ArchitectureChecklist } from "./architecture-checklist";
import { ArchitectureExtras, ArchitectureHeader } from "./architecture-details";
import { architectureExample } from "./architecture-demo";
import { reviewQueue } from "./review-queue";
import { ArchitectureDecision } from "./architecture-decision";
import { heading, panel } from "./review-components";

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
  if (!rows) return <PageSkeleton />;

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
  const back = <Button variant="subtle" onClick={() => show()} leftSection={<ArrowLeft />}>{t("back")}</Button>;
  if (!active) return <div className="space-y-4">{back}<p role="alert">{b("missing")}</p></div>;

  const title = active.form.name + " · V" + active.revision;
  const { decision, form } = active;
  const extras = <ArchitectureExtras item={active} reviewer={decision?.reviewer ?? me.user.name} />;
  return (
    <div className="min-w-0 space-y-4 pb-4">
      {back}
      <ArchitectureHeader item={active} actions={active !== architectureExample && <Button
        component={Link}
        href={"/business-cases/" + encodeURIComponent(active.code) + "?version=" + active.revision + "&from=architecture"}
        variant="default"
      >{b("viewLocked")}</Button>} />
      {decision ? <>
        {decision.comment && <section className={panel}>
          <h2 className={heading}>{t(decision.result === "return" ? "unfitRecord" : "conclusionRecord")}</h2>
          <p className="mt-2 text-sm whitespace-pre-wrap wrap-anywhere">{decision.comment}</p>
        </section>}
        <ArchitectureChecklist value={form.architecture} checks={decision.checks} />
        {extras}
      </> : <ArchitectureDecision key={requestKey(active)} architecture={form.architecture} extras={extras} onSubmit={(input) => {
        if (!decide(active.code, active.revision, input)) return false;
        setMessage(title + " · " + t(input.result) + " · " + t(input.result === "return" ? "backToOwner" : "nextGate"));
        show();
        return true;
      }} />}
    </div>
  );
}
