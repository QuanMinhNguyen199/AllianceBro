"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, UnstyledButton } from "@mantine/core";
import { ArrowLeft, Check } from "lucide-react";
import { statusTone } from "@/features/demands/status-tone";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { cn } from "@/lib/utils";
import type { InboxRow } from "@/features/demands/model";
import { caseUrl, fields, inboxUrl, missingFields, steps, type IntakeData } from "./model";
import { architectureChanged } from "./architecture";
import { Intake } from "./steps/intake";
import { ConfirmDialog } from "@/components/shared/feedback/confirm-dialog";
import { emptyPlan, readiness, readyToSubmit, type Plan, type Step } from "./plan";
import { noOrphan } from "@/lib/no-orphan";
import { Projects } from "./steps/projects";
import { Resources } from "./steps/resources";
import { OperationalCost } from "./steps/operational-cost";
import { FinancialLines } from "./steps/financial-lines";
import { FinancialOverview, Simulation } from "./steps/simulation";
import { Review, reviewItems } from "./steps/review";

import { VersionPicker } from "./version-picker";
import type { CaseVersion } from "./versions";
import { CaseBack } from "./case-header";

interface Props {
  versions?: CaseVersion[];
  editable?: boolean;
  initialPlan?: Plan;
  locked: boolean;
  returnUrl?: string;
  row?: InboxRow;
  initial: IntakeData;
  save: (form: IntakeData, plan: Plan, row?: InboxRow, submit?: boolean) => string | undefined;
}

export function BusinessCaseWizard({ versions = [], editable = false, row, initial, initialPlan = emptyPlan, locked, returnUrl, save }: Props) {
  const t = useTranslations("businessCases");
  const d = useTranslations("demands");
  const router = useRouter();
  const params = useSearchParams();
  const current = steps.find((step) => step === params.get("step")) ?? steps[0];
  const earlier = row && versions.length > 1 && row.revision < versions[0].revision;
  const previous = steps[steps.indexOf(current) - 1];
  const [data, setData] = useState(initial);
  const [plan, setPlan] = useState(initialPlan);
  const [confirm, setConfirm] = useState(false);
  const [issue, setIssue] = useState<string>();
  const checks = readiness(data, plan);
  const allowed = readyToSubmit(data, plan);
  const nextStep = steps[steps.indexOf(current) + 1];

  function update(change: Partial<Plan>) {
    if (locked) return;
    setPlan((state) => ({ ...state, ...(change.skipArchitecture === undefined && { simulated: false, run: undefined, lockedTotals: undefined }), ...change }));
    setNotice(null);
    setIssue(undefined);
  }
  const props = { plan, data, update, locked };
  const [validate, setValidate] = useState(false);
  const [notice, setNotice] = useState<"saved" | "saveError" | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const dirty = !locked && (
    JSON.stringify(plan) !== JSON.stringify(initialPlan) || fields.some(field => data[field] !== initial[field]) ||
    architectureChanged(data.architecture, initial.architecture)
  );

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    function guard(event: MouseEvent) {
      const link = event.target instanceof Element && event.target.closest("a[href]");
      if (link && !event.metaKey && !event.ctrlKey && !window.confirm(t("discard"))) event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", guard, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", guard, true);
    };
  }, [dirty, t]);

  useEffect(() => {
    form.current?.querySelector('[aria-current="step"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [current]);

  function goTo(step: Step) {
    setIssue(undefined);
    if (step === current) return;
    const url = new URL(window.location.href);
    url.searchParams.set("step", step);
    window.history.replaceState(null, "", url);
    form.current?.closest("main")?.scrollTo(0, 0);
  }

  function submit(next: boolean, send = false) {
    if (locked || (send && !allowed)) return;
    if (next && current === "projects" && !checks.projects) {
      setIssue(t("needProjects"));
      return;
    }
    const [first] = missingFields(data);
    if (first) {
      if (next && current !== "intake") return goTo(nextStep);
      setValidate(true);
      goTo("intake");
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("#" + first)?.focus());
      return;
    }
    setConfirm(false);
    const code = save(data, plan, row, send);
    if (!code) return setNotice("saveError");
    setNotice("saved");
    setIssue(undefined);
    form.current?.closest("main")?.scrollTo(0, 0);
    if (send) router.replace(caseUrl(params, code));
    else if (!row) router.replace(caseUrl(params, code, next ? nextStep : current));
    else if (next) goTo(nextStep);
  }

  function back() {
    if (previous) goTo(previous);
    else if (!dirty || window.confirm(t("discard"))) router.push(returnUrl ?? inboxUrl(params));
  }

  return (
    <form ref={form} noValidate className="relative shrink-0 [&_:is(input,textarea,button)]:scroll-mb-24" onSubmit={(event) => {
      event.preventDefault();
      if (event.target === event.currentTarget && !locked) submit(false);
    }}>
      <div className="space-y-4">
        <div className="space-y-4">
          <div>
            <CaseBack className="mb-3" />
            <h1 className="text-xl font-semibold wrap-anywhere sm:text-page-title">{row?.name ?? t("new")}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {versions.length < 2 && <StatusBadge tone={statusTone[locked && row ? row.status : "Draft"]} label={d(locked && row ? row.status : "Draft")} />}
              {row && <span>{row.code}{versions.length < 2 && " · " + d("revision", { number: row.revision })}</span>}
              {row && versions.length > 1 && (
                <VersionPicker versions={versions} code={row.code} revision={row.revision}
                  step={current} dirty={dirty} editable={editable} />
              )}
              {!row && t("unsaved")}
            </div>
          </div>
          <nav aria-label={t("stage")} className="overflow-x-auto rounded-lg border bg-card py-4 [scrollbar-width:thin]">
            {/* The strip scrolls on small screens, so the position is also written out. */}
            <p className="sticky left-0 mb-3 w-fit px-4 text-sm font-medium sm:hidden">{t("stepPosition", { number: steps.indexOf(current) + 1, total: steps.length })}</p>
            <ol className="grid min-w-[49rem] grid-cols-7">
              {steps.map((step, index) => {
                const active = step === current;
                const done = locked ? index < steps.indexOf(current) : !active && step !== "review" && checks[step];
                return (
                  <li key={step} className="relative before:absolute before:inset-x-0 before:top-4 before:h-0.5 before:bg-border first:before:left-1/2 last:before:right-1/2">
                    <UnstyledButton
                      aria-current={active ? "step" : undefined}
                      onClick={() => goTo(step)}
                      className={cn("group relative flex w-full flex-col items-center gap-2 rounded-md text-sm focus-visible:-outline-offset-2",
                        active ? "font-semibold text-primary" : "text-muted-foreground hover:text-primary")}
                    >
                      <span aria-hidden className={cn("grid size-8 place-items-center rounded-full border-2 bg-card",
                        active ? "border-primary bg-primary text-primary-foreground" : done ? "border-success-border bg-success-subtle text-success" : "group-hover:border-primary")}>
                        {done ? <Check className="size-4" /> : index + 1}
                      </span>
                      <span>{t(step)}{done && !locked && <span className="sr-only"> · {t("complete")}</span>}</span>
                    </UnstyledButton>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
        {locked && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-warning-border bg-warning-subtle p-3 text-warning">
            <span role="status">{t(earlier ? "earlierVersion" : "readOnly")}</span>
            {returnUrl && <UnstyledButton className="underline" onClick={() => router.push(returnUrl)}>{t("back")}</UnstyledButton>}
          </div>
        )}
        {current === "intake" && (
          <Intake
            data={data}
            errors={validate ? missingFields(data) : []}
            onChange={locked ? undefined : value => {
              setData(value);
              update({});
            }}
            architectureEditor={row && !locked ? {
              onChange: architecture => {
                setData({ ...data, architecture });
                setNotice(null);
              },
              // Save architecture against the persisted version, leaving other edits in the wizard.
              onSave: architecture => Boolean(save({ ...initial, architecture }, initialPlan, row)),
            } : undefined}
          />
        )}
        {current === "projects" && <Projects {...props} />}
        {current === "resources" && <Resources {...props} />}
        {current === "operational-cost" && <OperationalCost saveReason={() => submit(false)} {...props} />}
        {current === "benefits" && <FinancialLines {...props} kind="benefits" />}
        {["resources", "operational-cost", "benefits"].includes(current) && <FinancialOverview {...props} />}
        {current === "simulation" && <Simulation revision={row?.revision ?? 1} history={versions.flatMap(v => v.snapshot ?? [])} {...props} />}
        {current === "review" && <Review revision={row?.revision ?? 1} {...props} goTo={goTo} />}
        {issue && <p role="alert" className="text-sm text-destructive">{issue}</p>}
      </div>
      <footer className="sticky -bottom-page z-10 -mx-page mt-5 -mb-page flex flex-wrap items-center gap-2 border-t bg-card px-page py-3 [&_button]:h-control sm:[&_button]:min-w-32">
        <Button variant="default" className="mr-auto" onClick={back} leftSection={<ArrowLeft aria-hidden />}>{t("back")}</Button>
        {!locked && notice && <span role="status" className={"text-sm max-sm:order-first max-sm:basis-full " + (notice === "saved" ? "text-success" : "text-destructive")}>{t(notice)}</span>}
        {!locked && current === "review" && !allowed && (
          <span id="send-missing" role="status" className="text-sm font-medium text-warning max-sm:order-first max-sm:basis-full">
            {noOrphan(t("stillMissing", { items: reviewItems.filter((key) => !checks[key]).map((key) => t(key)).join(", ") }))}
          </span>
        )}
        {!locked && <Button variant="default" type="submit">{d("save")}</Button>}
        {current !== "review" ? (
          <Button onClick={() => locked ? goTo(nextStep) : submit(true)}>{t("next")}</Button>
        ) : locked ? (
          <Button onClick={() => router.push(returnUrl ?? inboxUrl(params))}>{t(returnUrl ? "back" : "inbox")}</Button>
        ) : (
          <Button disabled={!allowed} aria-describedby={allowed ? undefined : "send-missing"} onClick={() => setConfirm(true)}>{t("send")}</Button>
        )}
      </footer>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title={t("send")} description={t("sendNote")}
        confirmLabel={t("send")} onConfirm={() => submit(false, true)} />
    </form>
  );
}
