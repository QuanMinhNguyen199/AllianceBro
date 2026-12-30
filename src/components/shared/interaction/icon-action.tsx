"use client";

import type { ReactNode, Ref } from "react";
import { ActionIcon, Tooltip, type ActionIconProps, type ElementProps, type TooltipProps } from "@mantine/core";

interface IconActionProps extends Omit<ActionIconProps, "children">, ElementProps<"button", keyof ActionIconProps | "title" | "aria-label"> {
  // Shown in the tooltip on hover and keyboard focus.
  label: string;
  // Tells apart repeated buttons for a screen reader, e.g. the record name.
  context?: string;
  tooltip?: Pick<TooltipProps, "position" | "disabled">;
  ref?: Ref<HTMLButtonElement>;
  children: ReactNode;
}

// The only way to show a button without words. Use it for actions everyone knows; anything else keeps its label or goes in a RowMenu.
export function IconAction({ label, context, tooltip, children, ...props }: IconActionProps) {
  return (
    <Tooltip label={label} {...tooltip}>
      <ActionIcon {...props} aria-label={context ? `${label} · ${context}` : label}>{children}</ActionIcon>
    </Tooltip>
  );
}
