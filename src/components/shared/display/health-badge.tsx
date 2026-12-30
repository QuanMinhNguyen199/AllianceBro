"use client";

import { useTranslations } from "next-intl";
import { healthTone, worstCount, type Health, type HealthCause, type HealthRow } from "@/lib/health";
import { StatusBadge } from "./status-badge";

const SHOWN_CAUSES = 2;

interface HealthBadgeProps {
  health: Health | null;
  // Areas behind a status that is not on track, worst first.
  causes?: HealthCause[];
  // Only for a chart legend.
  dot?: boolean;
}

// The one way the new UI writes a project status: in words, with the areas that caused it.
export function HealthBadge({ health, causes = [], dot }: HealthBadgeProps) {
  const t = useTranslations("shared.health");
  const names = health === "RED" || health === "AMBER" ? causes.map((cause) => t(`cause.${cause}`)) : [];
  const more = names.length > SHOWN_CAUSES;
  return (
    <div className="inline-flex max-w-full items-center gap-1 whitespace-nowrap" title={more ? names.join(", ") : undefined}>
      <StatusBadge dot={dot} label={t(health ?? "NONE")} tone={healthTone[health ?? "NONE"]} />
      {names.length > 0 && (
        <span>
          · {names.slice(0, SHOWN_CAUSES).join(", ")}
          {more && <><span aria-hidden>…</span><span className="sr-only">, {names.slice(SHOWN_CAUSES).join(", ")}</span></>}
        </span>
      )}
    </div>
  );
}

// A group says how many projects need attention, and nothing when none does.
export function HealthCount({ rows }: { rows: HealthRow[] }) {
  const t = useTranslations("shared.health");
  const worst = worstCount(rows);
  return worst && <StatusBadge label={t(`group.${worst.level}`, { count: worst.count })} tone={healthTone[worst.level]} />;
}
