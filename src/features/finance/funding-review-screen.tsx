"use client";

import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Checkbox, Select, Table, TextInput } from "@mantine/core";
import { ArrowLeft, CircleAlert, CircleCheck, CircleX, Info } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { TableFrame } from "@/components/shared/data-table/table-frame";
import { NoAccess } from "@/components/no-access";
import { LoadingState } from "@/components/shared/feedback/loading-state";
import { useFundingQueue } from "./funding-context";
import { PageHeader } from "@/components/shared/display/page-header";
import { CheckProgress } from "@/components/shared/display/check-progress";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { DecisionForm } from "@/components/shared/forms/decision-form";
import { EMPTY_VALUE, formatDate, formatMoney, formatMonthYear } from "@/lib/formatters";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { available, fundingChecks, type CheckState, type FundingForm, type FundingReview } from "./funding-review";
import { useFundingDecisions } from "./mutations";
import { fundingListUrl } from "./routes";
import { Section } from "@/components/shared/display/section";
import { EmptyState } from "@/components/shared/feedback/empty-state";

const NO_COST_CENTER = "none";

interface FundingReviewScreenProps {
  projectId: string;
  // queue page to return to
  page: number;
}

export function FundingReviewScreen({ projectId, page }: FundingReviewScreenProps) {
  const t = useTranslations("finance.funding.detail");
  const { data: me } = useMe();
  const funding = useFundingQueue();
  if (!can(me, "finance.funding.read")) return <NoAccess />;
  if (funding === undefined) return <Message text={t("unavailable")} page={page} />;
  if (!funding) return <LoadingState variant="block" />;
  const review = funding.getReview(projectId);
  if (!review) return <Message text={t("notFound")} page={page} />;
  return <ReviewForm key={review.projectId} review={review} page={page} canWrite={can(me, "finance.funding.write")} />;
}

// Read-only users see the review but cannot allocate or return; the API checks the permission again.
function ReviewForm({ review, page, canWrite }: { review: FundingReview; page: number; canWrite: boolean }) {
  const t = useTranslations("finance.funding.detail");
  const locale = useLocale();
  const router = useRouter();
  const params = useSearchParams();
  const ids = { bucket: useId(), costCenter: useId(), amount: useId() };
  const money = (v: number | null) => formatMoney(v, "EUR", locale);
  const { record } = useFundingDecisions();
  const [form, setForm] = useState<FundingForm>({
    bucket: review.defaultBucket,
    costCenter: review.defaultCostCenter ?? "",
    amount: review.remaining === null ? null : Math.round(review.remaining),
    rationale: "",
    confirmed: false,
  });
  const [message, setMessage] = useState<{ tone: "warning" | "danger"; text: string } | null>(null);
  const [choice, setChoice] = useState<"GO" | "RETURNED">();
  const checks = fundingChecks(review, form);
  const bucket = review.buckets.find((b) => b.code === form.bucket);
  const set = <K extends keyof FundingForm>(key: K, value: FundingForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const amount = form.amount ?? 0;
  const amountMatches = review.remaining !== null && Math.round(amount) === Math.round(review.remaining);

  const conditions = (["bucket", "amount", "pool", "match", "confirmed"] as const).map((key) => ({ key, ok: checks[key] !== "fail" }));
  // The Board's own conditions are met by the same confirmation, so they count but need no separate name.
  const board = checks.conditions ? [checks.conditions] : [];
  const total = conditions.length + board.length;
  const met = conditions.filter(({ ok }) => ok).length + board.filter((state) => state !== "fail").length;

  // canGo and canReturn decide; this only names what is left for the chosen result.
  function missing() {
    if (review.returned) return t("checkReturned");
    if (!canWrite) return t("viewOnly");
    if (!choice) return t("chooseDecision");
    if (choice === "RETURNED") return checks.canReturn ? undefined : t("needReturnReason");
    if (checks.canGo) return;
    return t("stillMissing", { items: conditions.filter(({ ok }) => !ok).map(({ key }) => t(`missing.${key}`)).join(", ") });
  }

  function go() {
    if (!canWrite || !checks.canGo) return;
    const ok = record({
      projectId: review.projectId,
      code: review.code,
      name: review.name,
      type: "GO",
      at: new Date().toISOString(),
      bucket: form.bucket,
      costCenter: form.costCenter || null,
      amount,
      rationale: form.rationale.trim(),
    });
    if (!ok) return setMessage({ tone: "danger", text: t("saveFailed") });
    router.push(fundingListUrl(page, review.projectId, params));
  }

  function returnToBoard() {
    if (!canWrite || !checks.canReturn) return;
    const ok = record({
      projectId: review.projectId,
      code: review.code,
      name: review.name,
      type: "RETURNED",
      at: new Date().toISOString(),
      bucket: null,
      costCenter: null,
      amount: null,
      rationale: form.rationale.trim(),
    });
    setMessage(ok ? { tone: "warning", text: t("returnDone", { code: review.code }) } : { tone: "danger", text: t("saveFailed") });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="-mb-4 -ml-2.5">
        <Button
          component={Link}
          href={fundingListUrl(page, undefined, params)}
          variant="subtle"
          color="gray"
          size="xs"
          leftSection={<ArrowLeft aria-hidden />}
        >
          {t("back")}
        </Button>
      </div>
      <PageHeader title={review.name} />
      <div className="-mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-body">
        <span className="text-ink-secondary tabular-nums">{review.code}</span>
        <span className="font-medium">{t("currentStep", { number: review.returned ? 1 : 2, name: t(review.returned ? "stepBoard" : "stepAllocation") })}</span>
        {review.returned && <StatusBadge label={t("stateReturned")} tone="danger" />}
        <span className="text-ink-secondary">
          {review.plannedStart && review.plannedEnd
            ? t("planned", { from: formatMonthYear(review.plannedStart, locale), to: formatMonthYear(review.plannedEnd, locale) })
            : t("timelineNotSet")}
          {review.priority && ` · ${t("priority", { value: review.priority })}`}
        </span>
      </div>

      {message?.tone === "warning" && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-warning-border bg-warning-subtle px-4 py-3 text-body text-warning"
        >
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          {message.text}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-4">
          <Section title={t("boardTitle")}>
            <dl className="grid gap-x-4 gap-y-2 text-body sm:grid-cols-[14rem_1fr]">
              <dt className="text-ink-secondary">{t("sourceBusinessCase")}</dt>
              <dd>{review.board.businessCase}</dd>
              <dt className="text-ink-secondary">{t("boardDecision")}</dt>
              <dd>{t(review.board.withConditions ? "approvedWithConditions" : "approved")}</dd>
              <dt className="text-ink-secondary">{t("decidedBy")}</dt>
              <dd>{t("decidedByValue", { date: formatDate(review.board.decidedOn, locale) })}</dd>
              <dt className="text-ink-secondary">{t("fundingRequested")}</dt>
              <dd>{review.board.fundingRequested === null ? t("notEntered") : formatMoney(review.board.fundingRequested, review.board.currency, locale)}</dd>
              <dt className="text-ink-secondary">{t("boardRationale")}</dt>
              <dd>{review.board.rationale ?? EMPTY_VALUE}</dd>
            </dl>
            {review.board.conditions && (
              <p className="rounded-md border border-warning-border bg-warning-subtle px-3 py-2 text-body text-warning">
                <span className="font-medium">{t("boardConditions")}</span> {review.board.conditions}
              </p>
            )}
          </Section>

          <Section title={t("costTitle")}>
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-body">
              <CostLine label={t("resources")} value={money(review.cost.resources)} />
              <CostLine label={t("oneOff")} value={money(review.cost.oneOff)} />
              <CostLine
                label={t("sharedOneOff")}
                value={review.cost.sharedOneOff ? money(review.cost.sharedOneOff.amount / review.cost.sharedOneOff.projects) : EMPTY_VALUE}
              />
              <div className="col-span-2 border-t border-border" />
              <CostLine label={t("costTotal")} value={money(review.cost.total)} strong />
            </dl>
          </Section>

          <Section title={t("allocationTitle")}>
            {review.remaining === null && <p className="text-body text-warning">{t("missingEstimate")}</p>}
            <div className="grid gap-4 md:grid-cols-3">
              <Field id={ids.bucket} label={t("bucketLabel")} required>
                <Select
                  id={ids.bucket}
                  data={review.buckets.map(b => ({ value: b.code, label: `${b.code} · ${b.name}` }))}
                  value={form.bucket}
                  onChange={v => v && set("bucket", v)}
                  disabled={review.returned}
                />
              </Field>
              <Field id={ids.costCenter} label={t("costCenterLabel")}>
                <Select
                  id={ids.costCenter}
                  data={[
                    { value: NO_COST_CENTER, label: t("noCostCenter") },
                    ...review.costCenters.map(c => ({ value: c.code, label: `${c.code} · ${c.name}` })),
                  ]}
                  value={form.costCenter || NO_COST_CENTER}
                  onChange={v => v && set("costCenter", v === NO_COST_CENTER ? "" : v)}
                  disabled={review.returned}
                />
              </Field>
              <Field id={ids.amount} label={t("amountLabel")} required>
                <TextInput
                  id={ids.amount}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={1000}
                  value={form.amount ?? ""}
                  onChange={(e) => set("amount", e.target.value === "" ? null : Number(e.target.value))}
                  disabled={review.returned}
                  error={checks.amount === "fail" || checks.pool === "fail"}
                  classNames={{ input: "tabular-nums" }}
                />
              </Field>
            </div>

            {bucket && (
              <div >
                <TableFrame>
                  <caption className="sr-only">{t("allocationTitle")}</caption>
                  <Table.Thead>
                    <Table.Tr className="hover:bg-transparent">
                      {[t("colBucket"), t("colFiscalYear"), t("colPool"), t("colCommitted"), t("colAvailableBefore"), t("colAllocate"), t("colAvailableAfter")].map((h, i) => (
                        <Table.Th key={h} className={cn("px-3 text-caption font-medium text-ink-secondary", i >= 2 && "text-right")}>
                          {h}
                        </Table.Th>
                      ))}
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    <Table.Tr className="hover:bg-transparent">
                      <Table.Td className="px-3">
                        {bucket.code} · {bucket.name}
                      </Table.Td>
                      <Table.Td className="px-3">{bucket.fiscalYear ? `FY${bucket.fiscalYear}` : t("notSet")}</Table.Td>
                      <Table.Td className="px-3 text-right tabular-nums">{bucket.pool === null ? t("notSet") : money(bucket.pool)}</Table.Td>
                      <Table.Td className="px-3 text-right tabular-nums">{money(bucket.committed)}</Table.Td>
                      <Table.Td className="px-3 text-right tabular-nums">{available(bucket) === null ? EMPTY_VALUE : money(available(bucket) ?? 0)}</Table.Td>
                      <Table.Td className="px-3 text-right tabular-nums">{money(amount)}</Table.Td>
                      {/* Preview only; the API checks the pool again on GO. */}
                      <Table.Td className={cn("px-3 text-right tabular-nums", checks.pool === "fail" && "text-danger")}>
                        {available(bucket) === null ? EMPTY_VALUE : money((available(bucket) ?? 0) - amount)}
                      </Table.Td>
                    </Table.Tr>
                  </Table.Tbody>
                </TableFrame>
              </div>
            )}
            {bucket && bucket.pool === null && <p className="text-caption text-warning">{t("poolNotSet")}</p>}
          </Section>
        </div>

        <div className="flex flex-col gap-4">
          <Section className="xl:sticky xl:top-0">
            <DecisionForm
              title={t("decisionTitle")}
              options={[{ value: "GO", label: t("allocate") }, { value: "RETURNED", label: t("returnToBoard") }]}
              value={choice}
              onChange={setChoice}
              disabled={review.returned || !canWrite}
              comment={form.rationale}
              onCommentChange={(value) => set("rationale", value)}
              commentLabel={t(choice === "RETURNED" || !amountMatches ? "rationaleRequired" : "rationaleOptional")}
              commentRequired={choice === "RETURNED" || !amountMatches}
              missing={missing()}
              outcome={t(choice === "RETURNED" ? "returnNext" : "goNext")}
              error={message?.tone === "danger" ? message.text : undefined}
              submitLabel={t("confirmDecision")}
              onSubmit={() => (choice === "GO" ? go() : returnToBoard())}
            >
              {choice !== "RETURNED" && !review.returned && <div className="space-y-3">
                <CheckProgress label={t("checkProgress", { count: met, total })} value={met} max={total} />
                <ul className="flex flex-col gap-1.5 text-body">
                  <Check state={checks.bucket} label={t("checkBucket")} />
                  <Check state={checks.amount} label={t("checkAmount")} />
                  <Check
                    state={checks.pool}
                    label={
                      checks.pool === "warn"
                        ? t("checkPoolNotSet")
                        : t(checks.pool === "ok" ? "checkPool" : "checkPoolOver", { amount: money(checks.available ?? 0) })
                    }
                  />
                  <Check state={checks.match} label={t(checks.match === "fail" ? "checkMismatch" : amountMatches ? "checkMatch" : "checkRationale")} />
                  <Check state={checks.confirmed} label={t("checkConfirmed")} />
                  {checks.conditions && <Check state={checks.conditions} label={t("checkConditions")} />}
                </ul>
                <Checkbox checked={form.confirmed} onChange={(e) => set("confirmed", e.currentTarget.checked)} disabled={!canWrite} label={t("confirmLabel")} />
              </div>}
            </DecisionForm>
          </Section>
        </div>
      </div>
    </div>
  );
}

const CHECK_ICON: Record<CheckState, { icon: typeof CircleCheck; className: string }> = {
  ok: { icon: CircleCheck, className: "text-success" },
  warn: { icon: CircleAlert, className: "text-warning" },
  fail: { icon: CircleX, className: "text-danger" },
};

function Check({ state, label }: { state: CheckState; label: string }) {
  const { icon: Icon, className } = CHECK_ICON[state];
  return (
    <li className="flex items-start gap-2">
      <Icon className={cn("mt-0.5 size-4 shrink-0", className)} aria-hidden />
      <span>
        <span className="sr-only">{state}: </span>
        {label}
      </span>
    </li>
  );
}

function CostLine({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <>
      <dt className={strong ? "font-semibold" : undefined}>{label}</dt>
      <dd className={cn("text-right tabular-nums", strong && "font-semibold")}>{value}</dd>
    </>
  );
}

function Field({ id, label, required = false, children }: { id: string; label: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-body font-medium">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      {children}
    </div>
  );
}

function Message({ text, page }: { text: string; page: number }) {
  const t = useTranslations("finance.funding.detail");
  const params = useSearchParams();
  return (
    <div role="alert" className="m-auto">
      <EmptyState
        title={text}
        action={<Button component={Link} href={fundingListUrl(page, undefined, params)} variant="default" size="md">{t("back")}</Button>}
      />
    </div>
  );
}
