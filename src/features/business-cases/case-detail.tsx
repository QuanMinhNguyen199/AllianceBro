"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowRight, Eye, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { InboxRow } from "@/features/demands/model";
import { ReviewHistory, ReviewProgress, heading, panel } from "@/features/approvals/review-components";
import { reviewState } from "@/features/approvals/review-state";
import type { Snapshot } from "@/features/approvals/workflow";
import type { ValidatedVersion } from "./validated-version";
import { ApprovalEvents, SubmittedCase } from "./validated-tabs";
import { CaseHeader } from "./case-header";
import { caseUrl, fields, type IntakeData } from "./model";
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
  const params = useSearchParams();
  const path = caseUrl(params, row.code);
  const lockedUrl = (revision: number) => path + (path.includes("?") ? "&" : "?") + "version=" + revision;

  if (!validated) {
    return (
      <div className="space-y-5">
        <CaseHeader row={row} note={t("readOnly")} />
        <Intake data={form} />
      </div>
    );
  }

  // Older approved cases may carry no per-gate records; do not present them as still in progress.
  const recorded = reviewState(validated.snapshot).stages.some((stage) => stage.decision);

  return (
    <div className="space-y-5">
      <CaseHeader row={row}>
        <Button variant="outline" className="bg-card" onClick={() => window.print()}><Printer aria-hidden />{t("export")}</Button>
        <Button asChild variant="outline" className="bg-card"><Link href={lockedUrl(row.revision) + "&step=intake"}><Eye aria-hidden />{t("viewCase")}</Link></Button>
        {funding && <Button asChild><Link href="/finance/funding">{t("funding")}<ArrowRight aria-hidden /></Link></Button>}
      </CaseHeader>
      <div className={"grid items-start gap-5 print:hidden " + (recorded ? "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : "")}>
        {recorded && <ReviewProgress version={validated.snapshot} />}
        <section className={panel}><SubmittedCase version={validated} /></section>
      </div>
      {recorded && <details className={panel + " print:hidden"}>
        <summary className={heading + " cursor-pointer"}>{t("history")}</summary>
        <div className="mt-4"><ApprovalEvents version={validated} /></div>
      </details>}
      {!!history?.length && <div className="print:hidden"><ReviewHistory versions={history.slice().reverse()} href={lockedUrl} /></div>}
      <dl className="hidden divide-y print:block">
        {fields.map(field => (
          <div key={field} className="grid grid-cols-2 break-inside-avoid gap-4 py-2">
            <dt>{t(field)}</dt>
            <dd className="whitespace-pre-wrap wrap-anywhere">{form[field] || "—"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
