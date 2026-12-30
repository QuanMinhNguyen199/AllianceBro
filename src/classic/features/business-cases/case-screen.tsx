"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "@/classic/i18n";
import { NoAccess } from "@/classic/components/no-access";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";
import { latestRows, type Demand } from "@/features/demands/model";
import { useCases } from "@/features/business-cases/use-cases";
import { demoForm } from "@/features/business-cases/demo";
import { canEdit, caseUrl, inboxUrl, steps } from "@/features/business-cases/model";
import { BusinessCaseWizard } from "./business-case-wizard";
import { caseVersions } from "@/features/business-cases/versions";
import { ReviewStatus } from "@/classic/features/approvals/review-status";
import { ReviewHistory } from "@/classic/features/approvals/review-components";
import { submission } from "@/features/approvals/demo";
import { validatedVersion } from "@/features/business-cases/validated-version";
import { CaseDetail } from "./case-detail";

export function CaseScreen({ initial, edit, id }: { initial: Demand[] | null; edit?: boolean; id?: string }) {
  const { data: me } = useMe();
  const t = useTranslations();
  const params = useSearchParams();
  const { rows, drafts, save, revise } = useCases(initial);
  if (!can(me, "demand.read") || !can(me, "business-case.read")) return <NoAccess />;
  if (!initial) return <p>{t("demands.unavailable")}</p>;
  if (!rows) return <p role="status">{t("common.loading")}</p>;
  const row = latestRows(rows).find((item) => item.code === id);
  if (id && !row) return (
    <div role="alert">
      <p>{t("businessCases.missing")}</p>
      <Link href={inboxUrl(params)} className="text-primary underline">{t("businessCases.inbox")}</Link>
    </div>
  );
  const saved = drafts?.find((item) => item.code === id);
  const form = saved?.form ?? demoForm(row);
  const canCreate = can(me, "demand.create");
  const version = params.get("version");
  const reviewing = row && (!!saved?.boardDecision || row.status === "InReview" || row.status === "Returned");
  const validated = row?.status === "Validated" ? validatedVersion(row, saved) : undefined;
  const versions = row ? caseVersions(row, initial.find(item => item.code === row.code), saved?.history) : [];
  if (row && version !== null) {
    const selected = versions.find(v => String(v.revision) === version);
    if (!selected) return <Link href={inboxUrl(params)}>{t("businessCases.missing")} · {t("businessCases.inbox")}</Link>;
    const latest = validated?.snapshot ?? (reviewing ? submission(row, saved) : undefined);
    const snapshot = selected.snapshot ?? latest ?? { form, plan: saved?.plan };
    const origin = versions.find(v => String(v.revision) === params.get("fromVersion")) ?? selected;
    const source = origin.snapshot ?? latest;
    const request = encodeURIComponent([row.code, origin.revision, source?.round ?? 1].join(":"));
    const from = params.get("from");
    const step = steps.find(item => item === params.get("step")) ?? steps[0];
    const back = from === "board" && can(me, "board.decide")
      ? "/approvals/board?case=" + request + (source?.boardDecision ? "&history=1" : "")
      : from === "finance" && can(me, "finance.review")
      ? "/approvals/finance?case=" + request + (source?.financeDecision ? "&history=1" : "")
      : from === "owner" && can(me, "owner.approve")
      ? "/approvals/owner?case=" + request + (source?.ownerDecision ? "&history=1" : "")
      : from === "architecture" && can(me, "architecture.review")
      ? "/approvals/architecture?case=" + encodeURIComponent(row.code) + "&revision=" + origin.revision + (source?.decision ? "&history=1" : "")
      : caseUrl(params, row.code, canEdit(row, canCreate) ? step : undefined);
    return <BusinessCaseWizard key={row.code + ":" + selected.revision}
      row={{ ...row, ...snapshot.form, revision: selected.revision, status: selected.status }}
      initial={snapshot.form} versions={versions} editable={canEdit(row, canCreate)} initialPlan={snapshot.plan}
      locked returnUrl={back} save={save} />;
  }
  if (reviewing && !validated) {
    return <ReviewStatus row={row} saved={saved} canReview={can(me, "architecture.review")} canApprove={can(me, "owner.approve")} canFinance={can(me, "finance.review")} canBoard={can(me, "board.decide")} funding={can(me, "finance.funding.read")}
      revise={canCreate ? () => !!revise(row.code, row.revision) : undefined} />;
  }
  if (edit && canEdit(row, canCreate)) {
    return <>
      <BusinessCaseWizard key={me?.user.id + ":" + id} row={row} initial={form} versions={versions} editable initialPlan={saved?.plan} locked={false} save={save} />
      {row && !!saved?.history?.length && <div className="mt-4">
        <ReviewHistory versions={saved.history.slice().reverse()} href={(number) => {
          const path = caseUrl(params, row.code);
          return path + (path.includes("?") ? "&" : "?") + "version=" + number;
        }} />
      </div>}
    </>;
  }
  if (!row) return <NoAccess />;
  return <CaseDetail validated={validated} history={saved?.history} row={row} form={form} funding={can(me, "finance.funding.read")} />;
}
