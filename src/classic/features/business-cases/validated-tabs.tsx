import Link from "next/link";
import { Eye } from "lucide-react";
import { useFormatter, useTranslations } from "@/classic/i18n";
import { DataTable } from "@/classic/components/shared/data-table/data-table";
import { Button } from "@/classic/components/ui/button";
import type { ValidatedVersion } from "@/features/business-cases/validated-version";

export function SubmittedCase({ version, href }: { version: ValidatedVersion; href: string }) {
  const t = useTranslations("businessCases");
  const fmt = useFormatter();
  const { snapshot, totals } = version;
  const projects = snapshot.plan.projects;
  const money = (amount?: number) => amount == null ? "—" : fmt.number(amount) + " " + snapshot.form.currency;
  const rows = [
    [t("candidates"), t("selectedCount", { count: projects.length })],
    [t("chosenProjects"), projects.map(p => p.name).join(", ") || "—"],
    [t("deliveryTotal"), money(totals?.project)],
    [t("runningTotal"), money(totals?.costs)],
    [t("benefitTotal"), money(totals?.benefits)],
    [t("npv"), money(totals?.npv)],
  ];
  return <>
    <h3 className="font-semibold">{t("submittedTitle", { version: snapshot.revision })}</h3>
    <dl className="my-3 divide-y">
      {rows.map(([label, value]) => (
        <div className="grid gap-1 py-2 sm:grid-cols-[45%_1fr]" key={label}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
    <Button asChild variant="outline"><Link href={href}><Eye aria-hidden />{t("openSteps")}</Link></Button>
  </>;
}

export function ApprovalEvents({ version }: { version: ValidatedVersion }) {
  const t = useTranslations("businessCases");
  const a = useTranslations("approvals");
  const fmt = useFormatter();
  const numbers = { businessOwner: 1, finance: 2, board: 3 };
  return <>
    <h3 className="mb-3 font-semibold">{t("history")}</h3>
    <DataTable rows={version.events} caption={t("history")} empty={<p>{t("noHistory")}</p>}
      getRowId={e => [e.gate, e.at, e.due].join("-")}
      columns={[
        { id: "date", header: t("eventDate"), className: "w-44", cell: e => fmt.dateTime(e.at, {
          day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
          hourCycle: "h23", timeZone: "Asia/Ho_Chi_Minh",
        }) },
        { id: "event", header: t("eventName"), className: "w-60 whitespace-normal", cell: e => {
          if (!e.gate) return a("sent");
          const gate = e.gate === "architecture" ? t(e.gate) : t("gateName", { number: numbers[e.gate], name: t(e.gate) });
          return gate + " · " + (e.due ? t("assignedEvent") : a(e.conditional ? "approvedWithConditions" : "approved"));
        } },
        { id: "by", header: t("eventBy"), className: "w-48 whitespace-normal", cell: e => e.by },
        { id: "comments", header: t("eventNotes"), className: "min-w-60 whitespace-pre-wrap wrap-anywhere",
          cell: e => e.due ? t("dueEvent", { date: fmt.dateTime(new Date(e.due), { dateStyle: "medium", timeZone: "UTC" }) })
            : e.gate ? e.comment || "—" : a("roundLabel", { number: version.snapshot.round ?? 1 }) },
      ]} />
  </>;
}
