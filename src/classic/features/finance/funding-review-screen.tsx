"use client";

import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CircleAlert, CircleCheck, CircleX, Coins, Info, Undo2 } from "lucide-react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { NoAccess } from "@/classic/components/no-access";
import { LoadingState } from "@/classic/components/shared/feedback/loading-state";
import { useFundingQueue } from "@/features/finance/funding-context";
import { PageHeader } from "@/classic/components/shared/display/page-header";
import { StatusBadge } from "@/classic/components/shared/display/status-badge";
import { Button } from "@/classic/components/ui/button";
import { Checkbox } from "@/classic/components/ui/checkbox";
import { Input } from "@/classic/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/classic/components/ui/table";
import { Textarea } from "@/classic/components/ui/textarea";
import { EMPTY_VALUE, formatDate, formatMoney, formatMonthYear } from "@/lib/formatters";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { available, fundingChecks, type CheckState, type FundingForm, type FundingReview } from "@/features/finance/funding-review";
import { useFundingDecisions } from "@/features/finance/mutations";
import { fundingListUrl } from "@/features/finance/routes";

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
  const ids = { bucket: useId(), costCenter: useId(), amount: useId(), rationale: useId(), confirm: useId() };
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
  const checks = fundingChecks(review, form);
  const bucket = review.buckets.find((b) => b.code === form.bucket);
  const set = <K extends keyof FundingForm>(key: K, value: FundingForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const amount = form.amount ?? 0;
  const amountMatches = review.remaining !== null && Math.round(amount) === Math.round(review.remaining);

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

  const status = review.returned
    ? { label: t("stateReturned"), tone: "danger" as const }
    : review.board.withConditions
      ? { label: t("approvedWithConditions"), tone: "warning" as const }
      : { label: t("approved"), tone: "success" as const };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href={fundingListUrl(page, undefined, params)}>
            <ArrowLeft aria-hidden />
            {t("back")}
          </Link>
        </Button>
      </div>
      <PageHeader title={t("title")} description={t("subtitle")} />
      <div className="flex flex-wrap items-center gap-2 text-body">
        <span className="text-card-title font-semibold">
          {review.code} · {review.name}
        </span>
        <StatusBadge label={status.label} tone={status.tone} />
        <span className="text-ink-secondary">
          {review.plannedStart && review.plannedEnd
            ? t("planned", { from: formatMonthYear(review.plannedStart, locale), to: formatMonthYear(review.plannedEnd, locale) })
            : t("timelineNotSet")}
          {review.priority && ` · ${t("priority", { value: review.priority })}`}
        </span>
      </div>

      {message && (
        <div
          role="status"
          className={cn(
            "flex items-start gap-2 rounded-lg border px-4 py-3 text-body",
            message.tone === "danger" ? "border-danger-border bg-danger-subtle text-danger" : "border-warning-border bg-warning-subtle text-warning",
          )}
        >
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          {message.text}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-4">
          <Card title={t("boardTitle")}>
            <dl className="grid gap-x-4 gap-y-2 text-body sm:grid-cols-[14rem_1fr]">
              <dt className="text-ink-secondary">{t("sourceBusinessCase")}</dt>
              <dd>{review.board.businessCase}</dd>
              <dt className="text-ink-secondary">{t("boardDecision")}</dt>
              <dd>{t(review.board.withConditions ? "approvedWithConditions" : "approved")}</dd>
              <dt className="text-ink-secondary">{t("decidedBy")}</dt>
              <dd>{t("decidedByValue", { date: formatDate(review.board.decidedOn, locale) })}</dd>
              <dt className="text-ink-secondary">{t("fundingRequested")}</dt>
              <dd>{review.board.fundingRequested === null ? t("notEntered") : formatMoney(review.board.fundingRequested, review.board.currency, locale)}</dd>
              <dt className="text-ink-secondary">{t("currency")}</dt>
              <dd>
                {review.board.currency}
                {review.board.currency !== "EUR" && review.remaining !== null && <span className="block text-caption text-ink-secondary">{t("currencyNote")}</span>}
              </dd>
              <dt className="text-ink-secondary">{t("boardRationale")}</dt>
              <dd>{review.board.rationale ?? EMPTY_VALUE}</dd>
            </dl>
            {review.board.conditions && (
              <p className="rounded-md border border-warning-border bg-warning-subtle px-3 py-2 text-body text-warning">
                <span className="font-medium">{t("boardConditions")}</span> {review.board.conditions}
              </p>
            )}
          </Card>

          <Card title={t("costTitle")}>
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-body">
              <CostLine label={t("resources")} hint={t("resourcesHint")} value={money(review.cost.resources)} />
              <CostLine label={t("oneOff")} hint={t("oneOffHint")} value={money(review.cost.oneOff)} />
              <CostLine
                label={t("sharedOneOff")}
                hint={review.cost.sharedOneOff ? t("sharedValue", { amount: money(review.cost.sharedOneOff.amount), count: review.cost.sharedOneOff.projects }) : t("sharedNone")}
                value={review.cost.sharedOneOff ? money(review.cost.sharedOneOff.amount / review.cost.sharedOneOff.projects) : EMPTY_VALUE}
              />
              <div className="col-span-2 border-t border-border" />
              <CostLine label={t("costTotal")} hint={t("costTotalHint", { businessCase: review.board.businessCase })} value={money(review.cost.total)} strong />
            </dl>
          </Card>

          <Card title={t("allocationTitle")} hint={t(review.remaining === null ? "missingEstimate" : "allocationHint")}>
            <div className="grid gap-4 md:grid-cols-3">
              <Field id={ids.bucket} label={t("bucketLabel")} required>
                <Select value={form.bucket} onValueChange={(v) => set("bucket", v)} disabled={review.returned}>
                  <SelectTrigger id={ids.bucket} className="h-control w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {review.buckets.map((b) => (
                      <SelectItem key={b.code} value={b.code}>
                        {b.code} · {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field id={ids.costCenter} label={t("costCenterLabel")}>
                <Select value={form.costCenter || NO_COST_CENTER} onValueChange={(v) => set("costCenter", v === NO_COST_CENTER ? "" : v)} disabled={review.returned}>
                  <SelectTrigger id={ids.costCenter} className="h-control w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_COST_CENTER}>{t("noCostCenter")}</SelectItem>
                    {review.costCenters.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.code} · {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field id={ids.amount} label={t("amountLabel")} required>
                <Input
                  id={ids.amount}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={1000}
                  value={form.amount ?? ""}
                  onChange={(e) => set("amount", e.target.value === "" ? null : Number(e.target.value))}
                  disabled={review.returned}
                  aria-invalid={checks.amount === "fail" || checks.pool === "fail"}
                  className="h-control tabular-nums"
                />
              </Field>
            </div>

            {bucket && (
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <caption className="sr-only">{t("allocationTitle")}</caption>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      {[t("colBucket"), t("colFiscalYear"), t("colPool"), t("colCommitted"), t("colAvailableBefore"), t("colAllocate"), t("colAvailableAfter")].map((h, i) => (
                        <TableHead key={h} className={cn("px-3 text-caption font-medium text-ink-secondary", i >= 2 && "text-right")}>
                          {h}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow className="hover:bg-transparent">
                      <TableCell className="px-3">
                        {bucket.code} · {bucket.name}
                      </TableCell>
                      <TableCell className="px-3">{bucket.fiscalYear ? `FY${bucket.fiscalYear}` : t("notSet")}</TableCell>
                      <TableCell className="px-3 text-right tabular-nums">{bucket.pool === null ? t("notSet") : money(bucket.pool)}</TableCell>
                      <TableCell className="px-3 text-right tabular-nums">{money(bucket.committed)}</TableCell>
                      <TableCell className="px-3 text-right tabular-nums">{available(bucket) === null ? EMPTY_VALUE : money(available(bucket) ?? 0)}</TableCell>
                      <TableCell className="px-3 text-right tabular-nums">{money(amount)}</TableCell>
                      {/* Preview only; the API checks the pool again on GO. */}
                      <TableCell className={cn("px-3 text-right tabular-nums", checks.pool === "fail" && "text-danger")}>
                        {available(bucket) === null ? EMPTY_VALUE : money((available(bucket) ?? 0) - amount)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            )}
            {bucket && bucket.pool === null && <p className="text-caption text-warning">{t("poolNotSet")}</p>}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card title={t("decisionTitle")}>
            <ul className="flex flex-col gap-1.5 text-body">
              {review.returned && <Check state="fail" label={t("checkReturned")} />}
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

            <Field id={ids.rationale} label={t(amountMatches ? "rationaleOptional" : "rationaleRequired")}>
              <Textarea
                id={ids.rationale}
                rows={4}
                value={form.rationale}
                onChange={(e) => set("rationale", e.target.value)}
                placeholder={t("rationalePlaceholder")}
                disabled={review.returned}
              />
            </Field>
            <label htmlFor={ids.confirm} className="flex items-start gap-2 text-body">
              <Checkbox id={ids.confirm} checked={form.confirmed} onCheckedChange={(v) => set("confirmed", v === true)} disabled={review.returned} className="mt-0.5" />
              {t("confirmLabel")}
            </label>
            <div className="flex flex-wrap gap-2">
              <Button onClick={go} disabled={!canWrite || !checks.canGo}>
                <Coins aria-hidden />
                {t("allocate")}
              </Button>
              <Button variant="destructive" onClick={returnToBoard} disabled={!canWrite || !checks.canReturn}>
                <Undo2 aria-hidden />
                {t("returnToBoard")}
              </Button>
            </div>
            <p className="text-caption text-ink-secondary">{t("goNote")}</p>
            <p className="text-caption text-ink-secondary">{t("returnNote")}</p>
            <p className="text-caption text-muted-foreground">{t("demoNote")}</p>
          </Card>

          <Card title={t("workflowTitle")}>
            <ol className="flex flex-col gap-2 text-body">
              <Step label={t("stepBoard")} value={t(review.board.withConditions ? "stateWithConditions" : "stateApproved")} tone="success" />
              <Step label={t("stepAllocation")} value={t(review.returned ? "stateReturned" : "statePending")} tone={review.returned ? "danger" : "warning"} />
              <Step label={t("stepGo")} value={t("stateNotIssued")} tone="neutral" />
            </ol>
          </Card>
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

function Step({ label, value, tone }: { label: string; value: string; tone: "success" | "warning" | "danger" | "neutral" }) {
  return (
    <li className="flex items-center justify-between gap-2">
      <span>{label}</span>
      <StatusBadge label={value} tone={tone} />
    </li>
  );
}

function CostLine({ label, hint, value, strong = false }: { label: string; hint: string; value: string; strong?: boolean }) {
  return (
    <>
      <dt>
        <span className={strong ? "font-semibold" : undefined}>{label}</span>
        <span className="block text-caption text-ink-secondary">{hint}</span>
      </dt>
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
    <div role="alert" className="flex flex-col items-start gap-3">
      <p className="text-body">{text}</p>
      <Link href={fundingListUrl(page, undefined, params)} className="text-primary underline">
        {t("back")}
      </Link>
    </div>
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div>
        <h2 className="text-card-title font-semibold">{title}</h2>
        {hint && <p className="text-caption text-ink-secondary">{hint}</p>}
      </div>
      {children}
    </section>
  );
}
