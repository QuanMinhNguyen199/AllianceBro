import type { vi } from "@/i18n/messages";
import {
  ArrowLeftRight,
  Banknote,
  ChartGantt,
  ChartPie,
  CircleDollarSign,
  ClipboardList,
  Gauge,
  Inbox,
  Landmark,
  Layers,
  LayoutList,
  ListChecks,
  Network,
  ReceiptText,
  ShieldAlert,
  UserCheck,
  UserRoundPlus,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { Me } from "@/lib/me";
import { can } from "@/lib/permissions";

export interface NavItem {
  label: keyof typeof vi.nav;
  href: string;
  permission: string;
  icon: LucideIcon;
}

export interface NavGroup {
  // The first group holds the daily entries and needs no heading.
  label?: keyof typeof vi.nav;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { label: "myActions", href: "/", permission: "ppm.access", icon: ListChecks },
      { label: "inbox", href: "/demands", permission: "demand.read", icon: Inbox },
    ],
  },
  {
    label: "approvals",
    items: [
      { label: "architecture", href: "/approvals/architecture", permission: "architecture.review", icon: Network },
      { label: "owner", href: "/approvals/owner", permission: "owner.approve", icon: UserCheck },
      { label: "financeReview", href: "/approvals/finance", permission: "finance.review", icon: ReceiptText },
      { label: "board", href: "/approvals/board", permission: "board.decide", icon: Landmark },
    ],
  },
  {
    label: "finance",
    items: [
      { label: "funding", href: "/finance/funding", permission: "finance.funding.read", icon: Banknote },
      { label: "budget", href: "/finance/budget", permission: "finance.budget.read", icon: CircleDollarSign },
    ],
  },
  {
    label: "projects",
    items: [
      { label: "projectOverview", href: "/projects", permission: "projects.read", icon: LayoutList },
      { label: "plan", href: "/projects/plan", permission: "projects.read", icon: ChartGantt },
      { label: "resources", href: "/projects/resources", permission: "projects.read", icon: UsersRound },
      { label: "risks", href: "/projects/risks", permission: "projects.read", icon: ShieldAlert },
      { label: "status", href: "/projects/status", permission: "projects.read", icon: ClipboardList },
    ],
  },
  {
    label: "staffing",
    items: [
      { label: "bookings", href: "/resources/bookings", permission: "resources.read", icon: UserRoundPlus },
      { label: "resourceDashboard", href: "/resources", permission: "resources.read", icon: Gauge },
    ],
  },
  {
    label: "portfolio",
    items: [
      { label: "portfolioDashboard", href: "/portfolio", permission: "portfolio.read", icon: Layers },
      { label: "changes", href: "/portfolio/budget-changes", permission: "portfolio.read", icon: ArrowLeftRight },
      { label: "analytics", href: "/portfolio/analytics", permission: "portfolio.read", icon: ChartPie },
    ],
  },
];

export const NAV_ITEMS = NAV_GROUPS.flatMap(({ items }) => items);

export function getMenu(me: Me | undefined): NavItem[] {
  return NAV_ITEMS.filter(({ permission }) => can(me, permission));
}

// Groups with nothing to open are left out, so a heading never stands alone.
export function getMenuGroups(me: Me | undefined): NavGroup[] {
  const menu = getMenu(me);
  return NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => menu.includes(item)) }))
    .filter(({ items }) => items.length > 0);
}

export function getActiveItem(items: NavItem[], pathname: string): NavItem | undefined {
  return items
    .filter(({ href }) => pathname === href || (href !== "/" && pathname.startsWith(href + "/")))
    .sort((a, b) => b.href.length - a.href.length)[0];
}
