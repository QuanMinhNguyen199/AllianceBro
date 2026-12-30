"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Modal, type ModalProps } from "@mantine/core";
import { useTranslations } from "next-intl";
import { useReturnFocus } from "./use-return-focus";

interface AppDialogProps extends Pick<ModalProps, "size" | "className" | "classNames"> {
  title: ReactNode;
  // Business content under the title, e.g. the description someone entered; never an instruction.
  description?: ReactNode;
  opened?: boolean;
  onClose: () => void;
  bodyClassName?: string;
  children: ReactNode;
}

function Body({ className, children }: { className?: string; children: ReactNode }) {
  const body = useRef<HTMLDivElement>(null);
  // Start in the first field. A dialog that opens with something else to read starts on the close button, so it is not scrolled down.
  useLayoutEffect(() => {
    const first = body.current?.querySelector(":is(input:not([type=hidden]), textarea, button, a[href]):not(:disabled)");
    if (first?.matches("input, textarea")) first.setAttribute("data-autofocus", "");
  }, []);
  return <div ref={body} className={className}>{children}</div>;
}

export function AppDialog({ title, description, opened = true, onClose, bodyClassName = "flex flex-col gap-4", children, ...props }: AppDialogProps) {
  const t = useTranslations("shared");
  useReturnFocus(opened);
  return (
    <Modal opened={opened} onClose={onClose} title={title} closeButtonProps={{ "aria-label": t("close") }} {...props}>
      <Body className={bodyClassName}>
        {description && <p className="text-muted-foreground">{description}</p>}
        {children}
      </Body>
    </Modal>
  );
}
