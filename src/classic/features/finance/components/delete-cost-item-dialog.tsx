"use client";

import { useTranslations } from "@/classic/i18n";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/classic/components/ui/alert-dialog";
import { Button } from "@/classic/components/ui/button";
import type { CostItem } from "@/features/finance/budget-types";

interface DeleteCostItemDialogProps {
  item: CostItem | null;
  // the depreciation line linked to a CAPEX item, if any
  child: CostItem | null;
  onClose: () => void;
  onDelete: (ids: string[], mode: "single" | "both" | "capexOnly") => void;
}

// A CAPEX item with a depreciation line asks whether to delete both, like the Canvas app.
export function DeleteCostItemDialog({ item, child, onClose, onDelete }: DeleteCostItemDialogProps) {
  const t = useTranslations("finance.budget.bc.edit");
  return (
    <AlertDialog open={!!item} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
          <AlertDialogDescription>{item && t(child ? "deleteWithChild" : "deleteText", { name: item.name })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
          {item && child ? (
            <>
              <Button variant="outline" onClick={() => onDelete([item.id], "capexOnly")}>
                {t("deleteCapexOnly")}
              </Button>
              <Button variant="destructive" onClick={() => onDelete([item.id, child.id], "both")}>
                {t("deleteBoth")}
              </Button>
            </>
          ) : (
            item && (
              <Button variant="destructive" onClick={() => onDelete([item.id], "single")}>
                {t("delete")}
              </Button>
            )
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
