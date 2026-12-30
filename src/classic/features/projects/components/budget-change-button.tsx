"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { formatMoney } from "@/lib/formatters";
import type { BudgetChangeInput } from "@/features/projects/budget-change";
import { BudgetChangeDialog } from "./budget-change-dialog";

export interface BudgetChangeAccess {
  code: string;
  budget: number;
  donors: { code: string; name: string }[];
  pending: boolean;
  // the latest decided request, shown until a new one is sent
  last: { amount: number; approved: boolean; comment: string } | null;
  // returns false when nothing was saved
  submit: (input: BudgetChangeInput) => boolean;
}

export function BudgetChangeButton({ access, issueKey = null }: { access: BudgetChangeAccess; issueKey?: string | null }) {
  const t = useTranslations("projects.budgetChange");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  if (access.pending) return <span className="text-caption text-warning">{sent ? t("sent") : t("pending")}</span>;

  return (
    <div className="flex flex-col items-start gap-1">
      <Button variant="outline" onClick={() => setOpen(true)}>
        {t("open")}
      </Button>
      {access.last && (
        <span className={access.last.approved ? "text-caption text-success" : "text-caption text-danger"}>
          {access.last.approved ? t("approved", { amount: formatMoney(access.last.amount, "EUR", locale) }) : t("rejected", { comment: access.last.comment })}
        </span>
      )}
      {open && (
        <BudgetChangeDialog
          code={access.code}
          budget={access.budget}
          issueKey={issueKey}
          donors={access.donors}
          onSubmit={(input) => {
            if (!access.submit(input)) return false;
            setOpen(false);
            setSent(true);
            return true;
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
