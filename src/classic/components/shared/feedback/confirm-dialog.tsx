"use client";

import { useId, useState } from "react";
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
import { Textarea } from "@/classic/components/ui/textarea";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  // Return/Reject require a reason; the trimmed reason is passed to onConfirm.
  requireReason?: boolean;
  reasonLabel?: string;
  // Caller closes the dialog after the mutation succeeds; keep it open on error.
  onConfirm: (reason?: string) => void;
  pending?: boolean;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = false,
  requireReason = false,
  reasonLabel,
  onConfirm,
  pending = false,
}: ConfirmDialogProps) {
  const t = useTranslations();
  const reasonId = useId();
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();
  const canConfirm = !pending && (!requireReason || trimmed.length > 0);

  const handleOpenChange = (next: boolean) => {
    if (pending) return;
    if (!next) setReason("");
    onOpenChange(next);
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>

        {requireReason && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={reasonId} className="text-body font-medium">
              {reasonLabel ?? t("shared.reason")} <span className="text-danger">*</span>
            </label>
            <Textarea
              id={reasonId}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={pending}
              rows={4}
            />
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{cancelLabel ?? t("shared.cancel")}</AlertDialogCancel>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={!canConfirm}
            onClick={() => onConfirm(requireReason ? trimmed : undefined)}
          >
            {pending ? t("shared.processing") : (confirmLabel ?? t("shared.confirm"))}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
