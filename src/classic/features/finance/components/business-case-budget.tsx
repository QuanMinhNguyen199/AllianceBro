"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, ChartNoAxesColumnDecreasing, CircleAlert, CircleCheck, Download, FolderKanban, Pencil, Plus, Trash2, Wallet, X } from "lucide-react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { TableAction } from "@/classic/components/shared/data-table/inbox-table";
import { BudgetMetric, BudgetSection as Section, budgetHead } from "./budget-section";
import { StatusBadge, type StatusTone } from "@/classic/components/shared/display/status-badge";
import { EmptyState } from "@/classic/components/shared/feedback/empty-state";
import { Button } from "@/classic/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/classic/components/ui/table";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { BusinessCaseBudget as BusinessCaseBudgetData, CostGroup, CostItem, ItPlanStatus } from "@/features/finance/budget-types";
import type { CostItemInput } from "@/features/finance/budget-changes";
import { CostItemForm } from "./cost-item-form";
import { DeleteCostItemDialog } from "./delete-cost-item-dialog";
import { GroupedTable } from "./grouped-table";
import { YearMatrixTable } from "./year-matrix-table";

type ItFilter = "ALL" | "IT" | "NON_IT";

const STATUS_TONE: Record<ItPlanStatus, StatusTone> = {
  IN_PLAN: "success",
  NOT_APPROVED: "neutral",
  AWAITING_FUNDING: "warning",
  READY: "info",
  NEEDS_REVIEW: "warning",
};

// Same order as the Canvas app's cost group list.
const GROUP_ORDER: CostGroup[] = ["PROJECT_COST", "INFRASTRUCTURE", "LICENSE", "MAINTENANCE", "SUPPORT", "CAPEX", "DEPRECIATION"];

// Writes are passed in by the page; each returns false (or null) when nothing was saved.
export interface CostItemActions {
  save: (input: CostItemInput, id?: string) => boolean;
  remove: (ids: string[]) => boolean;
  depreciate: (capex: CostItem) => boolean;
  // number of lines added, null when saving failed
  generate: () => number | null;
  confirm: () => boolean;
}

interface BusinessCaseBudgetProps {
  data: BusinessCaseBudgetData;
  excludeDepreciation: boolean;
  actions?: CostItemActions;
}

export function BusinessCaseBudget({ data, excludeDepreciation, actions }: BusinessCaseBudgetProps) {
  const t = useTranslations("finance.budget");
  const locale = useLocale();
  const money = (value: number) => formatMoney(value, "EUR", locale);
  const [filter, setFilter] = useState<ItFilter>("ALL");
  const [form, setForm] = useState<{ open: boolean; item?: CostItem }>({ open: false });
  const [deleting, setDeleting] = useState<CostItem | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  // Once in the IT plan, cost lines are locked; budget changes go through Budget Changes.
  const editable = !!actions && data.status !== "IN_PLAN";
  const nextYear = data.firstFiscalYear;
  const notify = (ok: boolean, text: string) => setMessage({ ok, text });
  const childOf = (item: CostItem) => (item.group === "CAPEX" ? (data.items.find((i) => i.sourceItemId === item.id) ?? null) : null);

  function save(input: CostItemInput, id?: string) {
    if (!actions?.save(input, id)) return false;
    setForm({ open: false });
    notify(true, t(id ? "bc.edit.saved" : "bc.edit.added", { name: input.name }));
    return true;
  }

  function remove(ids: string[], mode: "single" | "both" | "capexOnly") {
    if (!deleting) return;
    const name = deleting.name;
    setDeleting(null);
    if (!actions?.remove(ids)) return notify(false, t("bc.edit.saveFailed"));
    notify(true, t(mode === "both" ? "bc.edit.deletedBoth" : mode === "capexOnly" ? "bc.edit.deletedCapexOnly" : "bc.edit.deleted", { name }));
  }

  function depreciate(item: CostItem) {
    if (childOf(item)) return notify(false, t("bc.edit.depreciationExists", { name: item.name }));
    if (!actions?.depreciate(item)) return notify(false, t("bc.edit.depreciationFailed"));
    notify(true, t("bc.edit.depreciated", { amount: money(Math.round((item.amount / 3) * 100) / 100) }));
  }

  function generate() {
    if (data.status === "NOT_APPROVED") return notify(false, t("bc.edit.notApproved"));
    const added = actions?.generate() ?? null;
    if (added === null) return notify(false, t("bc.edit.saveFailed"));
    notify(true, added > 0 ? t("bc.edit.generated", { count: added }) : t("bc.edit.generatedNone"));
  }

  function confirm() {
    if (!actions?.confirm()) return notify(false, t("bc.edit.saveFailed"));
    notify(true, t("bc.edit.confirmed", { budget: money(data.approvedBudget ?? 0), run: money(data.reconcile.run.costItems) }));
  }

  const counts = {
    ALL: data.items.length,
    IT: data.items.filter((i) => i.itClassification === "IT").length,
    NON_IT: data.items.filter((i) => i.itClassification === "NON_IT").length,
  };
  const visible = data.items.filter((i) => filter === "ALL" || i.itClassification === filter);
  // Group header totals only add up the rows shown under the active filter; the API owns the KPI figures.
  const groups = GROUP_ORDER.map((group) => ({ group, rows: visible.filter((i) => i.group === group) }))
    .filter((g) => g.rows.length > 0)
    .map((g) => ({
      id: g.group,
      label: t(`groups.${g.group}`),
      summary: t("report.itemCount", { count: g.rows.length }),
      total: money(g.rows.reduce((s, i) => s + i.amount, 0)),
      rows: [...g.rows].sort((a, b) => a.monthIncurred.localeCompare(b.monthIncurred)),
    }));

  const banner =
    data.status === "NEEDS_REVIEW"
      ? [
          t("bc.banner.NEEDS_REVIEW", { items: money(data.reconcile.run.costItems), businessCase: money(data.reconcile.run.businessCase) }),
          data.reconcile.oneTime.overBy !== null ? t("bc.banner.overBudget") : null,
        ]
          .filter(Boolean)
          .join(" ")
      : t(`bc.banner.${data.status}`);
  const bannerTone = STATUS_TONE[data.status];

  const amountCell = (i: CostItem) => (i.type === "RECURRING" ? t("bc.perYear", { amount: money(i.amount) }) : money(i.amount));
  const yearsCell = (i: CostItem) =>
    i.firstFiscalYear === i.lastFiscalYear
      ? t("bc.yearSingle", { year: i.firstFiscalYear })
      : t("bc.yearRange", { from: i.firstFiscalYear, to: i.lastFiscalYear });

  return (
    <div className="@container flex min-w-0 flex-col gap-5 lg:gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-secondary">
        <span className="font-semibold text-foreground wrap-anywhere">{data.code} · {data.name}</span>
        {t("bc.header", {
          costCenter: data.costCenter ?? t("bc.noCostCenter"),
          from: data.firstFiscalYear,
          to: data.lastFiscalYear,
        })}
      </div>

      <div
        role="status"
        className={cn(
          "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-4 py-3 text-sm",
          bannerTone === "success" && "border-success-border bg-success-subtle text-success",
          bannerTone === "warning" && "border-warning-border bg-warning-subtle text-warning",
          bannerTone === "info" && "border-info-border bg-info-subtle text-info",
          bannerTone === "neutral" && "border-border bg-muted text-muted-foreground",
        )}
      >
        <StatusBadge label={t(`bc.status.${data.status}`)} tone={bannerTone} className="bg-card px-2.5 py-1" />
        <span className="flex-1 basis-64">{banner}</span>
      </div>

      <div className="grid gap-3 @2xl:grid-cols-3">
        <BudgetMetric primary icon={Wallet}
          label={t("bc.kpiApproved")}
          value={data.approvedBudget !== null && data.approvedBudget > 0 ? money(data.approvedBudget) : t("bc.notFunded")}
        />
        <BudgetMetric icon={FolderKanban}
          label={t("bc.kpiOneTimeCapex")}
          value={money(data.oneTimeCapex.total)}
          hint={t("report.itNonIt", { it: money(data.oneTimeCapex.it), nonIt: money(data.oneTimeCapex.nonIt) })}
        />
        <BudgetMetric icon={CalendarClock}
          label={t(excludeDepreciation ? "bc.kpiRecurringExcl" : "bc.kpiRecurring")}
          value={money(data.recurring.total)}
          hint={t("report.itNonIt", { it: money(data.recurring.it), nonIt: money(data.recurring.nonIt) })}
        />
      </div>

      {message && (
        <p
          role="status"
          className={cn(
            "rounded-lg border px-4 py-3 text-body",
            message.ok ? "border-success-border bg-success-subtle text-success" : "border-danger-border bg-danger-subtle text-danger",
          )}
        >
          {message.text}
        </p>
      )}

      <Section
        title={t("bc.itemsTitle", { count: data.items.length })}
        actions={editable && (
          <div className="flex flex-wrap gap-2">
            <Button className="h-10 bg-card" variant="outline" onClick={generate}>
              <Download aria-hidden />
              {t("bc.edit.generate")}
            </Button>
            <Button className="h-10" onClick={() => setForm((f) => (f.open ? { open: false } : { open: true }))}>
              {form.open ? <X aria-hidden /> : <Plus aria-hidden />}
              {form.open ? t("bc.edit.closeForm") : t("bc.edit.addLine")}
            </Button>
          </div>
        )}
      >
        {editable && form.open && (
          <CostItemForm
            key={form.item?.id ?? "new"}
            initial={form.item && { ...form.item, years: form.item.group === "DEPRECIATION" ? form.item.years : null }}
            defaultMonth={`${nextYear}-01`}
            lastFiscalYear={data.lastFiscalYear}
            onSave={save}
            onCancel={() => setForm({ open: false })}
          />
        )}
        <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg bg-muted p-1 @max-sm:[&_button]:px-1.5 @max-sm:[&_button]:text-caption" role="group" aria-label={t("bc.colItClass")}>
          {(["ALL", "IT", "NON_IT"] as const).map((f) => (
            <Button key={f} variant="ghost" className="aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {t(f === "ALL" ? "bc.filterAll" : f === "IT" ? "bc.filterIt" : "bc.filterNonIt", { count: counts[f] })}
            </Button>
          ))}
        </div>
        <GroupedTable<CostItem>
          caption={t("bc.itemsTitle", { count: data.items.length })}
          columns={[
            { id: "name", header: t("bc.colItem"), cell: (i) => i.name },
            { id: "group", header: t("bc.colGroup"), cell: (i) => t(`groups.${i.group}`) },
            { id: "itClass", header: t("bc.colItClass"), cell: (i) => t(`itClass.${i.itClassification}`) },
            { id: "type", header: t("bc.colType"), cell: (i) => t(`types.${i.type}`) },
            { id: "start", header: t("bc.colStart"), cell: (i) => i.monthIncurred },
            { id: "years", header: t("bc.colYears"), cell: yearsCell },
            { id: "amount", header: t("bc.colAmount"), cell: amountCell, align: "right" },
            ...(editable
              ? [
                  {
                    id: "actions",
                    header: t("bc.edit.colActions"),
                    align: "right" as const,
                    cell: (i: CostItem) => (
                      <div className="flex justify-end gap-1">
                        {i.group === "CAPEX" && (
                          <TableAction label={t("bc.edit.depreciate")} context={i.name} onClick={() => depreciate(i)}>
                            <ChartNoAxesColumnDecreasing aria-hidden />
                          </TableAction>
                        )}
                        <TableAction label={t("bc.edit.edit")} context={i.name} onClick={() => setForm({ open: true, item: i })}>
                          <Pencil aria-hidden />
                        </TableAction>
                        <TableAction label={t("bc.edit.delete")} context={i.name} onClick={() => setDeleting(i)}>
                          <Trash2 aria-hidden className="text-danger" />
                        </TableAction>
                      </div>
                    ),
                  },
                ]
              : []),
          ]}
          groups={groups}
          getRowId={(i) => i.id}
          expandLabel={t("report.showItems")}
          collapseLabel={t("report.hideItems")}
          empty={<EmptyState variant={filter === "ALL" ? "no-data" : "no-results"} description={filter === "ALL" ? t("bc.itemsEmpty") : undefined} />}
        />
      </Section>

      <Section
        title={t("bc.matrixTitle", { code: data.code })}
        note={`${t("bc.matrixNote", { to: data.lastFiscalYear })}${excludeDepreciation ? ` ${t("bc.matrixNoteExcl")}` : ""}`}
      >
        <YearMatrixTable
          caption={t("bc.matrixTitle", { code: data.code })}
          firstHeader={t("costGroupHeader")}
          years={data.matrix.years}
          rows={data.matrix.rows.map((r) => ({ id: r.group, label: t(`groups.${r.group}`), amounts: r.amounts, total: r.total }))}
          totals={data.matrix.totals}
          grandTotal={data.matrix.grandTotal}
          empty={<EmptyState description={t("bc.matrixEmpty")} />}
        />
      </Section>

      <Section title={t("bc.planTitle")} note={t(`bc.planStatus.${data.status}`)}>
        <p className="text-body text-ink-secondary">
          {t("bc.planInfo", {
            budget: data.approvedBudget !== null ? money(data.approvedBudget) : t("bc.notFunded"),
            costCenter: data.costCenter ?? t("bc.notAllocated"),
          })}
        </p>
        <div className="overflow-hidden rounded-t-lg border-b">
          <Table>
            <caption className="sr-only">{t("bc.planTitle")}</caption>
            <TableHeader className="bg-accent">
              <TableRow className="hover:bg-transparent">
                {[t("bc.colCheck"), t("bc.colBusinessCase"), t("bc.colCostItems"), t("bc.colResult")].map((h) => (
                  <TableHead key={h} className={budgetHead}>
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              <CheckRow
                label={t("bc.checkOneTime")}
                businessCase={data.approvedBudget !== null ? t("bc.budgetValue", { amount: money(data.approvedBudget) }) : t("bc.notFunded")}
                costItems={money(data.reconcile.oneTime.costItems)}
                ok={data.reconcile.oneTime.ok}
                result={
                  data.reconcile.oneTime.ok
                    ? t("bc.withinBudget")
                    : data.reconcile.oneTime.overBy !== null
                      ? t("bc.overBy", { amount: money(data.reconcile.oneTime.overBy) })
                      : t("bc.noBudget")
                }
              />
              <CheckRow
                label={t("bc.checkRun")}
                businessCase={t("bc.runValue", { amount: money(data.reconcile.run.businessCase), lines: data.reconcile.run.lines })}
                costItems={money(data.reconcile.run.costItems)}
                ok={data.reconcile.run.ok}
                result={t(data.reconcile.run.ok ? "bc.runOk" : "bc.runDiff", {
                  delta: `${data.reconcile.run.delta > 0 ? "+" : ""}${money(data.reconcile.run.delta)}`,
                })}
              />
            </TableBody>
          </Table>
        </div>
        {data.openTasks.length > 0 && (
          <p className="text-caption text-ink-secondary">{t("bc.openTasks", { tasks: data.openTasks.join(", ") })}</p>
        )}
        {data.status === "IN_PLAN" ? (
          <div className="flex flex-wrap items-center gap-2 text-body">
            <StatusBadge label={t("bc.edit.inPlan")} tone="success" />
            <span className="text-ink-secondary">
              {t("bc.edit.lockedHint")}{" "}
              <Link href="/portfolio/budget-changes" className="text-primary underline">
                {t("bc.edit.budgetChangesLink")}
              </Link>
              .
            </span>
          </div>
        ) : (
          actions && (
            <div>
              {/* Only reconciled cost lines can be recorded in the IT plan; the API checks again. */}
              <Button onClick={confirm} disabled={data.status !== "READY"}>
                {t("bc.edit.confirmPlan")}
              </Button>
            </div>
          )
        )}
        {actions && <p className="text-caption text-muted-foreground">{t("bc.edit.demoNote")}</p>}
      </Section>

      <DeleteCostItemDialog item={deleting} child={deleting ? childOf(deleting) : null} onClose={() => setDeleting(null)} onDelete={remove} />
    </div>
  );
}

function CheckRow({ label, businessCase, costItems, ok, result }: { label: string; businessCase: string; costItems: string; ok: boolean; result: string }) {
  const Icon = ok ? CircleCheck : CircleAlert;
  return (
    <TableRow className="h-table-row hover:bg-row-hover">
      <TableCell className="px-3 text-body font-medium">{label}</TableCell>
      <TableCell className="px-3 text-body tabular-nums">{businessCase}</TableCell>
      <TableCell className="px-3 text-body tabular-nums">{costItems}</TableCell>
      <TableCell className={cn("px-3 text-body font-medium", ok ? "text-success" : "text-danger")}>
        <span className="inline-flex items-center gap-1.5">
          <Icon className="size-4" aria-hidden />
          {result}
        </span>
      </TableCell>
    </TableRow>
  );
}
