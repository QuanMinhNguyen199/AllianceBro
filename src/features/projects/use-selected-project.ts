"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ProjectSummary } from "./model";

// The selected project lives in `?project=<code>` so links from the overview open the right project.
// Falls back to the first project by code, like the Canvas app. Wrap callers in <Suspense>.
export function useSelectedProject(projects: ProjectSummary[]) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const sorted = [...projects].sort((a, b) => a.code.localeCompare(b.code));
  const requested = params.get("project");
  const selected = sorted.find((p) => p.code === requested) ?? sorted[0] ?? null;

  function select(code: string) {
    const next = new URLSearchParams(params.toString());
    next.set("project", code);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  return { projects: sorted, selected, select };
}
