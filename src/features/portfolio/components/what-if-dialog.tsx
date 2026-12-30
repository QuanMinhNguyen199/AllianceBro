"use client";

import { useId, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button, Select, TextInput, Textarea } from "@mantine/core";
import { ViewToggle } from "@/components/shared/filters/view-toggle";
import { AppDialog } from "@/components/shared/overlays/app-dialog";
import { formatDate, formatMoney, formatNumber } from "@/lib/formatters";
import type { PortfolioProject } from "../dashboard-model";
import {
  defaultImpact,
  impactView,
  proposedImpact,
  scenarioKinds,
  validateProposal,
  type ProposalBlock,
  type ProposalError,
  type ProposalImpact,
  type ProposalInput,
  type ScenarioKind,
} from "../what-if";

type Fields = { cost: string; days: string; fte: string };

const toFields = (impact: ProposalImpact): Fields => ({ cost: String(impact.costEur), days: String(impact.scheduleDays), fte: String(impact.fteFreed) });
// An empty field counts as 0, like PFDash.
const toNumber = (value: string) => (value.trim() === "" ? 0 : Number(value));

interface WhatIfDialogProps {
  project: PortfolioProject;
  portfolios: string[];
  block: ProposalBlock | null;
  // returns false when nothing was saved
  onPropose: (input: ProposalInput) => boolean;
  onClose: () => void;
}

export function WhatIfDialog({ project: p, portfolios, block, onPropose, onClose }: WhatIfDialogProps) {
  const t = useTranslations("portfolio.dashboard.whatIf");
  const locale = useLocale();
  const money = (v: number) => formatMoney(v, "EUR", locale);
  const ids = { cost: useId(), days: useId(), fte: useId(), target: useId(), note: useId() };
  const [kind, setKind] = useState<ScenarioKind>("STOP");
  const [fields, setFields] = useState<Fields>(() => toFields(defaultImpact(p, "STOP")));
  const [target, setTarget] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<ProposalError | "failed" | null>(null);
  const impact = proposedImpact(kind, { costEur: toNumber(fields.cost), scheduleDays: toNumber(fields.days), fteFreed: toNumber(fields.fte) });
  const view = impactView(p, kind, impact);
  const fte = formatNumber(impact.fteFreed, locale, 1);
  const set = (key: keyof Fields) => (value: string) => setFields((f) => ({ ...f, [key]: value }));

  function choose(next: ScenarioKind) {
    setKind(next);
    setFields(toFields(defaultImpact(p, next)));
    setError(null);
  }

  function propose() {
    const input: ProposalInput = { kind, target: kind === "SWITCH" ? target : null, impact, note: note.trim() };
    const invalid = validateProposal(input);
    if (invalid) return setError(invalid);
    if (!onPropose(input)) setError("failed");
  }

  const lines: string[] =
    kind === "STOP"
      ? [
          t("impact.stopReturn", { amount: money(view.budgetReturned) }) + (view.budgetReturned !== view.calculatedReturn ? t("impact.adjusted", { calculated: money(view.calculatedReturn) }) : ""),
          t("impact.people", { fte }),
          t("impact.stopBenefits", { amount: money(view.benefitsLost) }),
        ]
      : kind === "DEFER"
        ? [
            ...(view.newEnd && p.end ? [t("impact.deferEnd", { date: formatDate(view.newEnd, locale), was: formatDate(p.end, locale) })] : []),
            t("impact.deferSpend", { amount: money(view.remainingSpend) }),
            t("impact.people", { fte }),
          ]
        : [t("impact.switchTeam"), ...(target ? [t("impact.switchTarget", { target })] : [])];
  if (kind !== "STOP" && impact.costEur !== 0) lines.push(t("impact.cost", { amount: money(impact.costEur) }));
  const alert = block ? t(`block.${block}`, { code: p.code }) : error === "failed" ? t("failed") : error ? t(`error.${error}`) : null;

  return (
    <AppDialog
      onClose={onClose}
      size="42rem"
      title={t("title", { code: p.code, name: p.name })}
    >

      <ViewToggle
        fullWidth
        label={t("open")}
        value={kind}
        options={scenarioKinds.map(k => ({ value: k, label: t(`kind.${k}`) }))}
        onChange={choose}
      />

      <div className="flex flex-col gap-2">
        <div className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
          <Field id={ids.cost} label={t("fieldCost")}>
            <TextInput
              id={ids.cost}
              type="number"
              step={1000}
              value={fields.cost}
              onChange={(e) => set("cost")(e.target.value)}
              error={error === "cost"}
              classNames={{ input: "tabular-nums" }}
            />
          </Field>
          {kind === "DEFER" && (
            <Field id={ids.days} label={t("fieldDays")}>
              <TextInput
                id={ids.days}
                type="number"
                min={1}
                step={1}
                value={fields.days}
                onChange={(e) => set("days")(e.target.value)}
                error={error === "days"}
                classNames={{ input: "tabular-nums" }}
              />
            </Field>
          )}
          {kind !== "SWITCH" && (
            <Field id={ids.fte} label={t("fieldFte")}>
              <TextInput
                id={ids.fte}
                type="number"
                min={0}
                step={0.1}
                value={fields.fte}
                onChange={(e) => set("fte")(e.target.value)}
                error={error === "fte"}
                classNames={{ input: "tabular-nums" }}
              />
            </Field>
          )}
        </div>
      </div>

      {kind === "SWITCH" && (
        <Field id={ids.target} label={t("fieldTarget")} required>
          <Select
            id={ids.target}
            data={portfolios
                .filter((x) => x !== p.portfolio)
                .map(x => ({ value: x, label: x }))}
            value={target ?? null}
            onChange={next => next && setTarget(next)}
            error={error === "target"}
            placeholder={t("chooseTarget")}
          />
        </Field>
      )}

      <section className="flex flex-col gap-1.5 rounded-lg border border-info-border bg-info-subtle p-4 text-body" aria-live="polite">
        <h3 className="font-semibold">{t("impactTitle")}</h3>
        <ul className="list-disc space-y-1 pl-5 tabular-nums">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <Field id={ids.note} label={t("fieldNote")}>
        <Textarea id={ids.note} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>

      {alert && (
        <p role="alert" className={block === "pending" ? "text-body text-warning" : "text-body text-danger"}>
          {alert}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
        <Button variant="default" onClick={onClose}>{t("close")}</Button>
        <Button disabled={!!block} onClick={propose}>{t("propose")}</Button>
      </div>
    </AppDialog>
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
