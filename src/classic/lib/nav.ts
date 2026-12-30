import type { vi } from "@/classic/messages";
import {
  BriefcaseBusiness,
  ClipboardCheck,
  FolderKanban,
  Inbox,
  ListChecks,
  Settings,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Me } from "@/lib/me";
import { can } from "@/lib/permissions";

export interface NavItem {
  label: keyof typeof vi.nav;
  href: string;
  permission?: string;
}

export interface NavGroup {
  label: keyof typeof vi.nav;
  icon: LucideIcon;
  items: NavItem[];
}

// Items without a permission are visible placeholders until their page and API contract are ready.
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "tasks",
    icon: ListChecks,
    items: [{ label: "myActions", href: "/", permission: "ppm.access" }],
  },
  {
    label: "demand",
    icon: Inbox,
    items: [{ label: "inbox", href: "/demands", permission: "demand.read" }],
  },
  {
    label: "approvals",
    icon: ClipboardCheck,
    items: [
      { label: "architecture", href: "/approvals/architecture", permission: "architecture.review" },
      { label: "owner", href: "/approvals/owner", permission: "owner.approve" },
      { label: "financeReview", href: "/approvals/finance", permission: "finance.review" },
      { label: "board", href: "/approvals/board", permission: "board.decide" },
    ],
  },
  {
    label: "finance",
    icon: Wallet,
    items: [
      { label: "funding", href: "/finance/funding", permission: "finance.funding.read" },
      { label: "budget", href: "/finance/budget", permission: "finance.budget.read" },
    ],
  },
  {
    label: "projects",
    icon: FolderKanban,
    items: [
      { label: "projectOverview", href: "/projects", permission: "projects.read" },
      { label: "plan", href: "/projects/plan", permission: "projects.read" },
      { label: "resources", href: "/projects/resources", permission: "projects.read" },
      { label: "risks", href: "/projects/risks", permission: "projects.read" },
      { label: "status", href: "/projects/status", permission: "projects.read" },
    ],
  },
  {
    label: "staffing",
    icon: UsersRound,
    items: [
      { label: "bookings", href: "/resources/bookings", permission: "resources.read" },
      { label: "resourceDashboard", href: "/resources", permission: "resources.read" },
    ],
  },
  {
    label: "portfolio",
    icon: BriefcaseBusiness,
    items: [
      { label: "portfolioDashboard", href: "/portfolio", permission: "portfolio.read" },
      { label: "changes", href: "/portfolio/budget-changes", permission: "portfolio.read" },
      { label: "analytics", href: "/portfolio/analytics", permission: "portfolio.read" },
    ],
  },
  {
    label: "admin",
    icon: Settings,
    items: [
      { label: "importData", href: "/admin/import" },
      { label: "roles", href: "/admin/roles" },
    ],
  },
];

export const NAV_ITEMS = NAV_GROUPS.flatMap(({ items }) => items);

export function getMenu(me: Me | undefined): NavItem[] {
  return NAV_ITEMS.filter(({ permission }) => permission && can(me, permission));
}

export function getActiveItem(items: NavItem[], pathname: string): NavItem | undefined {
  return items
    .filter(({ href }) => pathname === href || (href !== "/" && pathname.startsWith(href + "/")))
    .sort((a, b) => b.href.length - a.href.length)[0];
}
