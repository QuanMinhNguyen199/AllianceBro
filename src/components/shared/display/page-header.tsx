import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  // Page-level actions; wrap each in a permission check at the call site.
  actions?: ReactNode;
  className?: string;
}

// For pages below a menu entry. A page named by the sidebar keeps its h1 for screen readers only.
export function PageHeader({ title, actions, className }: PageHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3", className)}>
      <h1 className="min-w-0 text-page-title font-semibold text-foreground">{title}</h1>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
