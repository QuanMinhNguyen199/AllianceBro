"use client";

import Link from "next/link";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { ActionIcon, Button, Menu, Tooltip, UnstyledButton } from "@mantine/core";
import { Ellipsis } from "lucide-react";
import { useTranslations } from "next-intl";
import { LinkSignal } from "@/components/nav-pending";
import { noOrphan } from "@/lib/no-orphan";
import { cn } from "@/lib/utils";

type RowTarget = { onClick: () => void; href?: never } | { href: string; onClick?: never };

type RowOpenerProps = RowTarget & Pick<ComponentProps<"button">, "aria-pressed" | "aria-haspopup" | "className"> & { children: ReactNode };

// The name of a record opens it, and so does a click anywhere on its row. A link when it goes to another page, a button when it opens here.
export function RowOpener({ href, onClick, className, children, ...aria }: RowOpenerProps) {
  const props = {
    "data-card-action": true,
    className: cn("inline-block rounded-sm text-left font-semibold wrap-anywhere text-primary", className),
  } as const;
  const name = typeof children === "string" ? noOrphan(children) : children;
  return href === undefined
    ? <UnstyledButton {...props} {...aria} onClick={onClick}>{name}</UnstyledButton>
    : <Link {...props} href={href}>{name}<LinkSignal href={href} /></Link>;
}

interface RowActionProps {
  label: string;
  context: string;
  // Opens the row, so a click anywhere on the row runs it. Leave out for actions that change data.
  opensRow?: boolean;
}

// A business step that is not the same as opening the record, so it keeps its own words.
export function RowAction({ label, context, href, onClick, opensRow = false }: RowActionProps & RowTarget) {
  const props = { variant: "subtle", "aria-label": label + " · " + context, "data-card-action": opensRow || undefined } as const;
  return href === undefined
    ? <Button {...props} onClick={onClick}>{label}</Button>
    : <Button {...props} component={Link} href={href}>{label}<LinkSignal href={href} /></Button>;
}

export type RowMenuItem = RowTarget & { label: string; icon?: ReactNode; danger?: boolean };

// Secondary actions of a row behind one button; every item has words, so touch users can read them too.
export function RowMenu({ context, items }: { context: string; items: RowMenuItem[] }) {
  const t = useTranslations("shared");
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    // An item may open a dialog, so focus goes back to the button before the item runs and not after the menu has closed.
    <Menu position="bottom-end" returnFocus={false}>
      <Tooltip label={t("moreActions")}>
        <Menu.Target>
          <ActionIcon ref={trigger} size="md" aria-label={`${t("moreActions")} · ${context}`}>
            <Ellipsis aria-hidden />
          </ActionIcon>
        </Menu.Target>
      </Tooltip>
      <Menu.Dropdown>
        {items.map(({ label, icon, danger, href, onClick }) => {
          const props = { leftSection: icon, color: danger ? "red" : undefined };
          return href === undefined
            ? <Menu.Item key={label} {...props} onClick={() => { trigger.current?.focus({ preventScroll: true }); onClick(); }}>{label}</Menu.Item>
            : <Menu.Item key={label} {...props} component={Link} href={href}>{label}</Menu.Item>;
        })}
      </Menu.Dropdown>
    </Menu>
  );
}
