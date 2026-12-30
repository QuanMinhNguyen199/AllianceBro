import type { ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { LinkSignal } from "@/components/nav-pending";
import { StatusBadge } from "@/components/shared/display/status-badge";
import type { InboxRow } from "@/features/demands/model";
import { statusTone } from "@/features/demands/status-tone";
import { inboxUrl } from "./model";
import { cn } from "@/lib/utils";

export function CaseBack({ className }: { className?: string }) {
  const t = useTranslations("businessCases");
  const params = useSearchParams();
  return (
    <Link href={inboxUrl(params)} className={cn("flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring print:hidden", className)}>
      <ArrowLeft aria-hidden className="size-4" />{t("inbox")}<LinkSignal href={inboxUrl(params)} />
    </Link>
  );
}

export function CaseHeader({ row, note, children }: { row: InboxRow; note?: string; children?: ReactNode }) {
  const d = useTranslations("demands");
  return (
    <header className="space-y-3">
      <CaseBack />
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-xl font-semibold wrap-anywhere sm:text-page-title">{row.name}</h1>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <StatusBadge className="whitespace-nowrap" label={d(row.status)} tone={statusTone[row.status]} />
            <span className="whitespace-nowrap">{row.code} · V{row.revision}{note && " · " + note}</span>
          </p>
        </div>
        {children && <div className="flex flex-wrap gap-2 print:hidden [&_a]:h-control [&_button]:h-control">{children}</div>}
      </div>
    </header>
  );
}

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-2.5">
          <dt className="shrink-0 whitespace-nowrap text-muted-foreground">{label}</dt>
          <dd className="text-right font-medium wrap-anywhere tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
