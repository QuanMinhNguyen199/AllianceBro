import { CircleCheck, FilePenLine, Mail, Undo2, Users } from "lucide-react";
import { useTranslations } from "@/classic/i18n";
import { SummaryFilter } from "@/classic/components/shared/filters/summary-filter";
import { inboxStats, type Filter, type InboxRow } from "@/features/demands/model";

const cards = [
  { key: "All", icon: Mail, tone: "neutral" },
  { key: "Draft", icon: FilePenLine, tone: "info" },
  { key: "Returned", icon: Undo2, tone: "warning" },
  { key: "InReview", icon: Users, tone: "review" },
  { key: "Validated", icon: CircleCheck, tone: "success" },
] as const;

interface Props {
  rows: InboxRow[];
  now: number;
  status: Filter;
  onSelect: (value: Filter) => void;
}

export function DemandSummary({ rows, now, status, onSelect }: Props) {
  const t = useTranslations("demands");
  const stats = inboxStats(rows, now);
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-5 2xl:gap-4">
      {cards.map(({ key, icon, tone }) => (
        <SummaryFilter
          key={key}
          label={key === "All" ? t("total") : t(key)}
          count={stats[key]}
          icon={icon}
          tone={tone}
          selected={status === key}
          onSelect={() => onSelect(key)}
          className={key === "All" ? "col-span-2 flex-row items-center xl:col-span-1" : undefined}
          hint={key === "All"
            ? <span className="text-success">{stats.recent > 0 && <span aria-hidden>▲ </span>}{t("recent", { count: stats.recent })}</span>
            : t("share", { percent: Math.round(100 * stats[key] / Math.max(1, stats.All)) })}
        />
      ))}
    </div>
  );
}
