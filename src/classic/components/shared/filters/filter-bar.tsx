"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { Input } from "@/classic/components/ui/input";
import { cn } from "@/lib/utils";

interface FilterBarProps {
  search: string;
  // Called after the user stops typing; the screen resets to page 1.
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  debounceMs?: number;
  // Extra filter controls (dropdowns, date ranges) owned by the screen.
  children?: ReactNode;
  // Shown only when some filter is active.
  onReset?: () => void;
  hasActiveFilters?: boolean;
  className?: string;
}

export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder,
  debounceMs = 300,
  children,
  onReset,
  hasActiveFilters = false,
  className,
}: FilterBarProps) {
  const t = useTranslations();
  const placeholder = searchPlaceholder ?? t("shared.search");
  const [draft, setDraft] = useState(search);
  const [syncedSearch, setSyncedSearch] = useState(search);

  // Sync when the screen changes search from outside (e.g. reset).
  if (search !== syncedSearch) {
    setSyncedSearch(search);
    setDraft(search);
  }

  useEffect(() => {
    if (draft === search) return;
    const timer = setTimeout(() => onSearchChange(draft.trim()), debounceMs);
    return () => clearTimeout(timer);
  }, [draft, search, debounceMs, onSearchChange]);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <div className="relative w-full sm:w-72">
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-control pl-8"
        />
      </div>
      {children}
      {onReset && hasActiveFilters && (
        <Button variant="ghost" className="h-control" onClick={onReset}>
          <X aria-hidden />
          {t("shared.clearFilters")}
        </Button>
      )}
    </div>
  );
}

export function InboxFilters(props: FilterBarProps) {
  return (
    <FilterBar
      {...props}
      className={cn(
        "justify-end gap-2 sm:gap-3 sm:[&>div:first-child]:max-w-sm sm:[&>div:first-child]:flex-1 [&_input]:bg-card [&_input]:shadow-none",
        props.className,
      )}
    />
  );
}
