"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/classic/components/ui/table";
import { Textarea } from "@/classic/components/ui/textarea";
import { formatDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { closureValid, failedChecks, type ClosureInfo, type ClosureReason, type ClosureRecord } from "@/features/projects/lifecycle-model";

interface ClosurePanelProps {
  info: ClosureInfo;
  // returns false when nothing was saved
  onSubmit: (record: ClosureRecord) => boolean;
  onCancel: () => void;
}

export function ClosurePanel({ info, onSubmit, onCancel }: ClosurePanelProps) {
  const t = useTranslations("projects.closure");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const ids = { lessons: useId(), handover: useId() };
  const [reason, setReason] = useState<ClosureReason>("COMPLETED");
  const [lessons, setLessons] = useState("");
  const [handover, setHandover] = useState("");
  const [error, setError] = useState<"explainHandover" | "failed" | null>(null);
  const failed = failedChecks(info);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "start" });
  }, []);

  const checks = [
    { ok: info.openMilestones === 0, text: info.openMilestones === 0 ? t("milestonesOk") : t("milestonesOpen", { count: info.openMilestones }) },
    { ok: info.openTasks === 0, text: info.openTasks === 0 ? t("tasksOk") : t("tasksOpen", { count: info.openTasks }) },
    { ok: info.activeBookings === 0, text: info.activeBookings === 0 ? t("bookingsOk") : t("bookingsOpen", { count: info.activeBookings }) },
    { ok: info.openRaid === 0, text: info.openRaid === 0 ? t("raidOk") : t("raidOpen", { count: info.openRaid }) },
    {
      ok: info.reportRecent,
      text: info.reportRecent && info.lastReport
        ? t("reportOk", { date: formatDate(info.lastReport, locale) })
        : info.lastReport
          ? t("reportOld", { date: formatDate(info.lastReport, locale) })
          : t("reportNone"),
    },
  ];

  function submit() {
    if (!closureValid(info, handover)) return setError("explainHandover");
    const ok = onSubmit({ code: info.code, reason, lessons: lessons.trim(), handover: handover.trim(), at: new Date().toISOString() });
    if (!ok) setError("failed");
  }

  return (
    <section ref={panel} tabIndex={-1} className="flex scroll-mt-4 flex-col gap-4 rounded-lg border border-primary/40 bg-card p-4" aria-label={t("title", { code: info.code, name: info.name })}>
      <div>
        <h2 className="text-card-title font-semibold">{t("title", { code: info.code, name: info.name })}</h2>
        <p className="text-caption text-ink-secondary">{t("hint")}</p>
      </div>

      <div className="flex flex-wrap gap-1 [&_button]:h-auto [&_button]:min-h-8 [&_button]:whitespace-normal" role="radiogroup" aria-label={t("reasonLabel")}>
        {(["COMPLETED", "MERGED"] as const).map((r) => (
          <Button key={r} size="sm" role="radio" aria-checked={reason === r} variant={reason === r ? "outline" : "ghost"} onClick={() => setReason(r)}>
            {t(`reason.${r}`)}
          </Button>
        ))}
      </div>

      {info.returnedComment && (
        <p className="rounded-md border border-warning-border bg-warning-subtle px-3 py-2 text-body text-warning">{t("returned", { comment: info.returnedComment })}</p>
      )}

      <div className="grid gap-4 @min-[60rem]:grid-cols-[2fr_3fr] [&>div]:min-w-0">
        <div className="flex flex-col gap-2">
          <h3 className="text-body font-semibold">
            {t("checksTitle")} <span className="font-normal text-ink-secondary">· {failed === 0 ? t("allMet") : t("notMet", { count: failed })}</span>
          </h3>
          <ul className="flex flex-col gap-1.5 text-body">
            {checks.map((c) => {
              const Icon = c.ok ? CircleCheck : CircleAlert;
              return (
                <li key={c.text} className="flex items-start gap-2">
                  <Icon className={cn("mt-0.5 size-4 shrink-0", c.ok ? "text-success" : "text-warning")} aria-hidden />
                  {c.text}
                </li>
              );
            })}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="text-body font-semibold">
            {t("costTitle")} <span className="font-normal text-ink-secondary">· {t("costHint")}</span>
          </h3>
          <div className="overflow-hidden rounded-lg border [&_th]:bg-accent [&_th]:whitespace-normal [&_th]:text-accent-foreground [&_td:first-child]:whitespace-normal">
            <Table>
              <caption className="sr-only">{t("costTitle")}</caption>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-3 text-caption">{t("colItem")}</TableHead>
                  <TableHead className="px-3 text-right text-caption">{t("colAllocated")}</TableHead>
                  <TableHead className="px-3 text-right text-caption">{t("colFinal")}</TableHead>
                  <TableHead className="px-3 text-right text-caption">{t("colUnspent")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...info.costs]
                  .sort((a, b) => b.allocated - a.allocated)
                  .map((c) => {
                    const unspent = c.allocated - c.final;
                    return (
                      <TableRow key={c.id} className="hover:bg-row-hover">
                        <TableCell className="px-3">{c.name}</TableCell>
                        <TableCell className="px-3 text-right tabular-nums">{money(c.allocated)}</TableCell>
                        <TableCell className="px-3 text-right tabular-nums">{money(c.final)}</TableCell>
                        <TableCell className={cn("px-3 text-right tabular-nums", unspent < 0 && "text-danger")}>
                          {unspent < 0 ? t("over", { amount: money(-unspent) }) : money(unspent)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
              <TableFooter>
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={2} className="px-3 font-semibold">{t("total", { budget: money(info.budget) })}</TableCell>
                  <TableCell className="px-3 text-right font-semibold tabular-nums">{money(info.finalCost)}</TableCell>
                  <TableCell className="px-3 text-right font-semibold tabular-nums">{money(Math.max(0, info.budget - info.finalCost))}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={ids.lessons} className="text-body font-medium">
            {t("lessons")}
          </label>
          <Textarea id={ids.lessons} rows={3} value={lessons} onChange={(e) => setLessons(e.target.value)} placeholder={t("lessonsPlaceholder")} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={ids.handover} className="text-body font-medium">
            {t("handover")}
            {failed > 0 && <span className="text-danger"> *</span>}
          </label>
          <Textarea
            id={ids.handover}
            rows={3}
            value={handover}
            onChange={(e) => setHandover(e.target.value)}
            placeholder={t("handoverPlaceholder")}
            aria-invalid={error === "explainHandover"}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="text-body text-danger">
          {t(error === "failed" ? "failed" : "explainHandover")}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={submit}>{t("submit")}</Button>
        <Button variant="ghost" onClick={onCancel}>
          {t("cancel")}
        </Button>
      </div>
    </section>
  );
}
