"use client";

import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Pagination } from "@/components/shared/data-table/pagination";
import { FlaggedDate } from "@/components/shared/display/flagged-date";
import { Section } from "@/components/shared/display/section";
import { StatusBadge } from "@/components/shared/display/status-badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { formatDate } from "@/lib/formatters";
import { noOrphan } from "@/lib/no-orphan";
import type { MilestoneStatus } from "../model";
import { milestoneTone } from "../tones";
import { ProjectName } from "./project-name";

// The two cards on top of the project and the portfolio overview, so both start the same way.

const ATTENTION_SIZE = 5;

interface AttentionCardProps {
  // Already in the order they should be handled; `label` says what happened.
  items: { id: string; severity: 1 | 2; projectCode: string; label: string; message: string; when: string | null }[];
  actions?: ReactNode;
}

export function AttentionCard({ items, actions }: AttentionCardProps) {
  const t = useTranslations("projects.overview");
  const locale = useLocale();
  const [page, setPage] = useState(1);

  return (
    <Section title={t("attentionTitle")} className="@min-[65rem]:col-span-2" actions={actions}>
      {items.length === 0 ? (
        <EmptyState title={t("attentionEmpty")} />
      ) : (
        <div>
          <ul className="divide-y">
            {items.slice((page - 1) * ATTENTION_SIZE, page * ATTENTION_SIZE).map((item) => (
              <li key={item.id} data-card className="-mx-2 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-2 py-2.5 text-sm @xl:min-h-table-row @xl:py-1 @xl:grid-cols-[4.5rem_12rem_1fr_6rem] @xl:items-center">
                <ProjectName code={item.projectCode} />
                <StatusBadge label={item.label} tone={item.severity === 1 ? "danger" : "warning"} className="@max-xl:order-first @max-xl:col-span-2" />
                <span className="wrap-anywhere @max-xl:order-last @max-xl:col-span-2">{noOrphan(item.message)}</span>
                <span className="text-right whitespace-nowrap tabular-nums text-muted-foreground">{item.when ? formatDate(item.when, locale) : ""}</span>
              </li>
            ))}
          </ul>
          {items.length > ATTENTION_SIZE && <Pagination page={page} pageSize={ATTENTION_SIZE} total={items.length} onPageChange={setPage} />}
        </div>
      )}
    </Section>
  );
}

interface UpcomingCardProps {
  title: string;
  empty: string;
  milestones: { id: string; date: string; projectCode: string; name: string; status: MilestoneStatus }[];
}

export function UpcomingCard({ title, empty, milestones }: UpcomingCardProps) {
  const t = useTranslations("projects.milestoneStatus");
  const locale = useLocale();
  return (
    <Section title={title}>
      {milestones.length === 0 ? (
        <EmptyState title={empty} />
      ) : (
        <ul className="divide-y">
          {[...milestones].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 7).map((m) => (
            <li key={m.id} className="grid grid-cols-[1fr_auto] min-h-table-row items-center gap-x-4 gap-y-1 py-1 text-sm">
              <span className="wrap-anywhere">{noOrphan(`${m.projectCode} · ${m.name}`)}</span>
              <FlaggedDate date={formatDate(m.date, locale)} status={t(m.status)} tone={milestoneTone[m.status]} />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
