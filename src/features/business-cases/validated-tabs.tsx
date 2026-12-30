import { useFormatter, useTranslations } from "next-intl";
import { DataTable } from "@/components/shared/data-table/data-table";
import { Facts } from "./case-header";
import type { ValidatedVersion } from "./validated-version";

export function SubmittedCase({ version }: { version: ValidatedVersion }) {
  const t = useTranslations("businessCases");
  const fmt = useFormatter();
  const { snapshot, totals } = version;
  const projects = snapshot.plan.projects;
  const money = (amount: number) => fmt.number(amount) + " " + snapshot.form.currency;
  const rows: [string, string][] = [
    [t("projects"), projects.map(p => p.name).join(", ") || "—"],
    ...(totals ? [
      [t("deliveryTotal"), money(totals.project)],
      [t("runningTotal"), money(totals.costs)],
      [t("benefitTotal"), money(totals.benefits)],
      [t("npv"), money(totals.npv)],
    ] satisfies [string, string][] : []),
  ];
  return <>
    <h2 className="mb-2 text-card-title font-semibold">{t("summary")}</h2>
    <Facts rows={rows} />
    {!totals && <p className="mt-2 text-sm text-muted-foreground">{t("noRun")}</p>}
  </>;
}

export function ApprovalEvents({ version }: { version: ValidatedVersion }) {
  const t = useTranslations("businessCases");
  const a = useTranslations("approvals");
  const fmt = useFormatter();
  const numbers = { businessOwner: 1, finance: 2, board: 3 };
  return <>
    <DataTable rows={version.events} caption={t("history")} empty={<p>{t("noHistory")}</p>}
      getRowId={e => [e.gate, e.at, e.due].join("-")}
      columns={[
        { id: "date", header: t("eventDate"), className: "w-44 min-w-32", cell: e => fmt.dateTime(e.at, {
          day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
          hourCycle: "h23", timeZone: "Asia/Ho_Chi_Minh",
        }) },
        { id: "event", header: t("eventName"), className: "w-60 min-w-48 whitespace-normal", cell: e => {
          if (!e.gate) return a("sent");
          const gate = e.gate === "architecture" ? t(e.gate) : t("gateName", { number: numbers[e.gate], name: t(e.gate) });
          return gate + " · " + (e.due ? t("assignedEvent") : a(e.conditional ? "approvedWithConditions" : "approved"));
        } },
        { id: "by", header: t("eventBy"), className: "w-48 min-w-40 whitespace-normal", cell: e => e.by },
        { id: "comments", header: t("eventNotes"), className: "min-w-60 whitespace-pre-wrap wrap-anywhere",
          cell: e => e.due ? t("dueEvent", { date: fmt.dateTime(new Date(e.due), { dateStyle: "medium", timeZone: "UTC" }) })
            : e.gate ? e.comment || "—" : a("roundLabel", { number: version.snapshot.round ?? 1 }) },
      ]} />
  </>;
}
