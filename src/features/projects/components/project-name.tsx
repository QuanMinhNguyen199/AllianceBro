"use client";

import { RowOpener } from "@/components/shared/data-table/row-actions";
import { noOrphan } from "@/lib/no-orphan";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

export const projectHref = (screen: "plan" | "status", code: string) => `/projects/${screen}?project=${encodeURIComponent(code)}`;

// The first column of every project table: "code · name", which opens the project for those who may read it.
export function ProjectName({ code, name }: { code: string; name?: string }) {
  const { data: me } = useMe();
  const label = name ? `${code} · ${name}` : code;
  return can(me, "projects.read")
    ? <RowOpener href={projectHref("plan", code)}>{label}</RowOpener>
    : <span className="font-semibold">{noOrphan(label)}</span>;
}
