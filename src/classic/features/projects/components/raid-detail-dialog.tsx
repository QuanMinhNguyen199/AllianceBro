"use client";

import { useId, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/classic/components/ui/dialog";
import { Textarea } from "@/classic/components/ui/textarea";
import { EMPTY_VALUE, formatDate } from "@/lib/formatters";
import { statusActions, type RaidItem, type RaidStatus } from "@/features/projects/risk-model";
import { BudgetChangeButton, type BudgetChangeAccess } from "./budget-change-button";

export interface RaidDetailWrites {
  // each returns false when nothing was saved
  setStatus: (item: RaidItem, status: RaidStatus) => boolean;
  explain: (item: RaidItem, cause: string, explanation: string) => boolean;
  push: (item: RaidItem, cause: string, explanation: string) => boolean;
}

interface RaidDetailDialogProps {
  item: RaidItem;
  writes?: RaidDetailWrites;
  // issues only: ask the Portfolio Manager for budget
  budgetChange?: BudgetChangeAccess;
  onClose: () => void;
}

export function RaidDetailDialog({ item, writes, budgetChange, onClose }: RaidDetailDialogProps) {
  const t = useTranslations("projects.risks");
  const locale = useLocale();
  const ids = { cause: useId(), explanation: useId() };
  const [cause, setCause] = useState(item.cause);
  const [explanation, setExplanation] = useState(item.boardExplanation);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const date = (d: string | null) => (d ? formatDate(d, locale) : EMPTY_VALUE);
  const risk = item.type === "RISK";

  const done = (saved: boolean, text: string) => setMessage(saved ? { ok: true, text } : { ok: false, text: t("edit.failed") });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("edit.detailTitle", { key: item.key, title: item.title })}</DialogTitle>
          <DialogDescription>{item.description ?? t(`edit.type.${item.type}`)}</DialogDescription>
        </DialogHeader>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-body sm:grid-cols-3">
          <Fact label={t("edit.colType")}>{t(`edit.type.${item.type}`)}</Fact>
          <Fact label={t("colStatus")}>{t(`raidStatus.${item.status}`)}</Fact>
          <Fact label={t("colOwner")}>{item.owner ?? EMPTY_VALUE}</Fact>
          {risk ? (
            <>
              <Fact label={t("edit.fieldProbability")}>{t(`level.${item.likelihood}`)}</Fact>
              <Fact label={t("edit.fieldImpact")}>{t(`level.${item.severity}`)}</Fact>
              <Fact label={t("colScore")}>{t("scoreValue", { score: item.score, level: t(`level.${item.scoreLevel}`) })}</Fact>
              <Fact label={t("edit.fieldResponse")}>{item.response ? t(`response.${item.response}`) : EMPTY_VALUE}</Fact>
            </>
          ) : (
            <Fact label={t("edit.fieldSeverity")}>{t(`level.${item.severity}`)}</Fact>
          )}
          <Fact label={t("edit.fieldArea")}>{item.impactArea ? t(`area.${item.impactArea}`) : EMPTY_VALUE}</Fact>
          <Fact label={t("edit.colRaised")}>{date(item.raisedOn)}</Fact>
          <Fact label={t("colDue")}>
            <span className={item.overdue ? "text-danger" : undefined}>
              {date(item.dueDate)}
              {item.overdue && ` · ${t("overdueTag")}`}
            </span>
          </Fact>
        </dl>
        <dl className="flex flex-col gap-2 text-body">
          <Fact label={t(risk ? "edit.fieldPlan" : "edit.fieldResolution")}>{item.resolutionPlan ?? EMPTY_VALUE}</Fact>
          <Fact label={t("colAffected")}>
            {item.affected.length ? item.affected.map((a) => `${a.task} · ${t(`health.${a.kind}`)}`).join(", ") : t("edit.noAffected")}
          </Fact>
        </dl>

        {budgetChange && item.type === "ISSUE" && item.status !== "CLOSED" && <BudgetChangeButton access={budgetChange} issueKey={item.key} />}

        {writes && (
          <div className="flex flex-wrap gap-2">
            {statusActions(item.status).map((s) => (
              <Button
                key={s}
                variant={s === "CLOSED" ? "default" : "outline"}
                onClick={() => done(writes.setStatus(item, s), t("edit.statusSaved", { status: t(`raidStatus.${s}`) }))}
              >
                {t(`edit.statusTo.${s}`)}
              </Button>
            ))}
          </div>
        )}

        <section className="flex flex-col gap-3 rounded-lg border border-border p-3">
          <h3 className="text-body font-semibold">{t("edit.explainTitle")}</h3>
          <p className="text-caption text-ink-secondary">{item.escalatedAt ? t("edit.pushedOn", { date: date(item.escalatedAt) }) : t("edit.notPushed")}</p>
          {writes ? (
            <>
              <label htmlFor={ids.cause} className="sr-only">
                {t("edit.causeLabel")}
              </label>
              <Textarea id={ids.cause} rows={2} value={cause} placeholder={t("edit.causePlaceholder")} onChange={(e) => setCause(e.target.value)} />
              <label htmlFor={ids.explanation} className="sr-only">
                {t("edit.explanationLabel")}
              </label>
              <Textarea
                id={ids.explanation}
                rows={3}
                value={explanation}
                placeholder={t("edit.explanationPlaceholder")}
                onChange={(e) => setExplanation(e.target.value)}
              />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => done(writes.explain(item, cause, explanation), t("edit.explanationSaved"))}>
                  {t("edit.saveExplanation")}
                </Button>
                <Button disabled={!explanation.trim()} onClick={() => done(writes.push(item, cause, explanation), t("edit.pushed"))}>
                  {t("edit.push")}
                </Button>
              </div>
            </>
          ) : (
            <dl className="flex flex-col gap-2 text-body">
              <Fact label={t("edit.causeLabel")}>{item.cause || EMPTY_VALUE}</Fact>
              <Fact label={t("edit.explanationLabel")}>{item.boardExplanation || EMPTY_VALUE}</Fact>
            </dl>
          )}
        </section>

        {message && (
          <p role="status" className={message.ok ? "text-body text-success" : "text-body text-danger"}>
            {message.text}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col">
      <dt className="text-caption text-ink-secondary">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
