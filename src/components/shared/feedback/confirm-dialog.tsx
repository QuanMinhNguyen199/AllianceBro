"use client";

import { settle } from "@/theme/mantine-theme";
import { useState, type ReactNode } from "react";
import { Button, Modal, Textarea } from "@mantine/core";
import { useTranslations } from "next-intl";
import { useReturnFocus } from "@/components/shared/overlays/use-return-focus";

interface AlertModalProps {
  opened: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}

// Asks before something hard to undo: only an explicit button or Escape closes it.
export function AlertModal({ opened, onClose, title, description, children }: AlertModalProps) {
  useReturnFocus(opened);
  return (
    <Modal.Root opened={opened} onClose={onClose} closeOnClickOutside={false} size="26rem" centered padding="lg" radius="lg" transitionProps={settle}>
      <Modal.Overlay backgroundOpacity={0.25} />
      <Modal.Content ref={(node) => { node?.setAttribute("role", "alertdialog"); }}>
        <Modal.Header>
          <Modal.Title>{title}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {description && <p className="mb-4 text-ink-secondary">{description}</p>}
          {children}
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
}

export function AlertModalFooter({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap justify-end gap-2 pt-2">{children}</div>;
}

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  // Block confirm until a non-empty reason is typed (e.g. reject, return for changes).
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
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();
  const canConfirm = !pending && (!requireReason || trimmed.length > 0);

  const close = () => {
    if (pending) return;
    setReason("");
    onOpenChange(false);
  };

  return (
    <AlertModal opened={open} onClose={close} title={title} description={description}>
      {requireReason && (
        <Textarea
          label={reasonLabel ?? t("shared.reason")}
          withAsterisk
          data-autofocus
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          disabled={pending}
          rows={4}
          className="mb-4"
        />
      )}
      <AlertModalFooter>
        <Button variant="default" size="md" disabled={pending} onClick={close} data-autofocus={!requireReason || undefined}>
          {cancelLabel ?? t("shared.cancel")}
        </Button>
        <Button size="md" color={destructive ? "red" : undefined} disabled={!canConfirm} onClick={() => onConfirm(requireReason ? trimmed : undefined)}>
          {pending ? t("shared.processing") : (confirmLabel ?? t("shared.confirm"))}
        </Button>
      </AlertModalFooter>
    </AlertModal>
  );
}
