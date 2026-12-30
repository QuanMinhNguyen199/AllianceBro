"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "@/classic/i18n";
import { ArrowLeft, ArrowRight, CircleCheck } from "lucide-react";
import { Button } from "@/classic/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/classic/components/ui/tabs";
import { StatusBadge } from "@/classic/components/shared/display/status-badge";
import type { InboxRow } from "@/features/demands/model";
import { reviewState } from "@/features/approvals/review-state";
import { ReviewHistory } from "@/classic/features/approvals/review-components";
import type { Snapshot } from "@/features/approvals/workflow";
import type { ValidatedVersion } from "@/features/business-cases/validated-version";
import { ApprovalEvents, SubmittedCase } from "./validated-tabs";
import { caseUrl, fields, inboxUrl, type IntakeData } from "@/features/business-cases/model";
import { Intake } from "./steps/intake";

interface Props {
  row: InboxRow;
  form: IntakeData;
  funding: boolean;
  validated?: ValidatedVersion;
  history?: Snapshot[];
}

export function CaseDetail({ row, form, funding, validated, history }: Props) {
  const t = useTranslations("businessCases");
  const d = useTranslations("demands");
  const params = useSearchParams();
  const [tab, setTab] = useState("overview");
  const fmt = useFormatter();
  const approved = !!validated;
  const route = validated ? reviewState(validated.snapshot).stages : [];
  const path = caseUrl(params, row.code);
  const lockedUrl = (revision: number) => path + (path.includes("?") ? "&" : "?") + "version=" + revision;
  const version = row.revision;
  const reference = row.code + " / V" + version + " • " + d(row.status);
  const card = "min-w-0 rounded-lg border bg-card p-4 lg:p-5";

  return (
    <div className="flex min-h-0 flex-1 flex-col print:block">
      <header className="space-y-1.5 pb-4">
        <h1 className="truncate text-2xl font-semibold" title={row.name}>{row.name}</h1>
        <p className="text-sm wrap-anywhere text-muted-foreground">
          {d("revision", { number: version })} · {t(row.status === "Draft" ? "readOnly" : "locked")} · {row.code}
        </p>
        <StatusBadge className="min-w-28 justify-center" label={d(row.status)}
          tone={approved ? "success" : row.status === "Returned" ? "warning" : "info"} />
      </header>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pb-4 print:overflow-visible print:[&_button]:hidden">
        {approved && <>
          <section className="flex items-center gap-5 rounded-lg border border-success-border bg-success-subtle p-5 lg:gap-7 lg:p-8">
            <CircleCheck aria-hidden className="size-6 shrink-0 fill-success text-success-subtle" />
            <div>
              <h2 className="text-xl font-semibold text-success">{t("approvedTitle")}</h2>
              <p className="mt-1">{t("approvedNote")}</p>
            </div>
          </section>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className={card + " flex flex-col gap-4"}>
              <h2 className="text-card-title font-semibold">{t("validation")}</h2>
              <h3 className="rounded-xl bg-success-subtle p-3 text-xl font-semibold text-success">{t("validatedCase")}</h3>
              <p>{reference}<br />{validated.totals ? t("simulation") + " · NPV " + fmt.number(validated.totals.npv) + " " + validated.snapshot.form.currency : t("noRun")}</p>
              <p>{t("approved")}<br />{t("fundingNote")}</p>
              <div className="mt-auto grid gap-3 pt-6 sm:grid-cols-2">
                <Button variant="outline" asChild><Link href={lockedUrl(version) + "&step=projects"}>{t("viewLocked")}</Link></Button>
                <Button variant="outline" onClick={() => window.print()}>{t("export")}</Button>
              </div>
            </section>
            <section className={card + " flex flex-col gap-4"}>
              <h2 className="text-card-title font-semibold">{t("newVersion")}</h2>
              <h3 className="rounded-xl bg-muted p-3 text-xl font-semibold">{t("revision")}</h3>
              <p>{reference}<br />{t("copy", { version: version + 1 })}<br />{t("blocked")}</p>
              <Button disabled variant="secondary" className="mt-auto">{t("createRevision", { version: version + 1 })}</Button>
            </section>
          </div>
        </>}
        {approved ? (
          <Tabs value={tab} onValueChange={setTab} className="min-w-0 gap-4 print:hidden">
            <TabsList variant="line" className="w-full justify-start overflow-x-auto overflow-y-hidden border-b group-data-horizontal/tabs:h-12 [&_button]:flex-none [&_button]:px-4 [&_button]:after:bg-primary [&_button[data-active]]:text-primary">
              <TabsTrigger value="overview">{t("overview")}</TabsTrigger>
              <TabsTrigger value="submitted">{t("submitted", { version })}</TabsTrigger>
              <TabsTrigger value="history">{t("history")}</TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <section className={card}><h3 className="text-sm text-muted-foreground">{t("status")}</h3>{d(row.status)}</section>
                <section className={card}><h3 className="text-sm text-muted-foreground">{t("reviewer")}</h3>{t("none")}</section>
              </div>
              <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
                <section className={card}>
                  <h3 className="font-semibold">{t("progress")} · {t("count", { count: route.filter((stage) => stage.approved).length, total: route.length })}</h3>
                  <ol className="mt-4 space-y-4">
                    {route.map(({ gate, approved: passed }, index) => (
                      <li key={gate} className="flex items-center gap-3">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full border bg-muted">{index + 1}</span>
                        {t(gate)}
                        <span className="ml-auto rounded-full bg-muted px-2 py-1 text-xs">{t(passed ? "passed" : "waiting")}</span>
                      </li>
                    ))}
                  </ol>
                </section>
                <section className={card}>
                  <h3 className="mb-3 font-semibold">{t("summary")}</h3>
                  <dl className="divide-y">
                    {[
                      [t("code"), row.code], [d("version"), "V" + version + " · " + t("readOnly")],
                      [t("route"), t("stages", { count: route.length })], [t("architecture"), t(validated.snapshot.plan.skipArchitecture ? "archSkipped" : "mandatory")],
                    ].map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-2 py-2">
                        <dt className="text-muted-foreground">{label}</dt><dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>
            </TabsContent>
            <TabsContent value="submitted" className={card}>
              <SubmittedCase version={validated} href={lockedUrl(version) + "&step=intake"} />
            </TabsContent>
            <TabsContent value="history" className="space-y-4">
              <section className={card}><ApprovalEvents version={validated} /></section>
              {!!history?.length && <ReviewHistory versions={history.slice().reverse()} href={lockedUrl} />}
            </TabsContent>
          </Tabs>
        ) : <Intake data={form} />}
      </div>
      {approved && <dl className="hidden divide-y print:block">
        {fields.map(field => (
          <div key={field} className="grid grid-cols-2 break-inside-avoid gap-4 py-2">
            <dt>{t(field)}</dt>
            <dd className="whitespace-pre-wrap wrap-anywhere">{form[field] || "—"}</dd>
          </div>
        ))}
      </dl>}
      <footer className="flex flex-wrap justify-between gap-2 pt-4 print:hidden [&_a]:h-control sm:[&_a]:min-w-52">
        <Button asChild variant="outline"><Link href={inboxUrl(params)}><ArrowLeft aria-hidden />{t("inbox")}</Link></Button>
        {approved && funding && <Button asChild><Link href="/finance/funding">{t("funding")}<ArrowRight aria-hidden /></Link></Button>}
      </footer>
    </div>
  );
}
