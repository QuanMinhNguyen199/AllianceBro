"use client";

import { useTranslations } from "next-intl";
import { Button } from "@mantine/core";
import { AlertModal, AlertModalFooter } from "@/components/shared/feedback/confirm-dialog";
import type { CostItem } from "../budget-types";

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
    <AlertModal
      opened={!!item}
      onClose={onClose}
      title={t("deleteTitle")}
      description={item && t(child ? "deleteWithChild" : "deleteText", { name: item.name })}
    >
      <AlertModalFooter>
        <Button variant="default" onClick={onClose} data-autofocus>{t("cancel")}</Button>
        {item && child ? (
          <>
            <Button variant="default" onClick={() => onDelete([item.id], "capexOnly")}>
              {t("deleteCapexOnly")}
            </Button>
            <Button color="red" onClick={() => onDelete([item.id, child.id], "both")}>
              {t("deleteBoth")}
            </Button>
          </>
        ) : (
          item && (
            <Button color="red" onClick={() => onDelete([item.id], "single")}>
              {t("delete")}
            </Button>
          )
        )}
      </AlertModalFooter>
    </AlertModal>
  );
}
