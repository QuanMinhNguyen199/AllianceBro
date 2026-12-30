"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Paper, Skeleton } from "@mantine/core";
import { pageKind } from "@/lib/page-kind";

const times = (count: number) => Array.from({ length: count }, (_, i) => i);

function Rows({ count }: { count: number }) {
  return (
    <div className="divide-y border-b">
      {times(count).map((i) => (
        <div key={i} className="flex h-table-row items-center gap-6 px-3">
          <Skeleton h={12} w={["42%", "34%", "38%"][i % 3]} />
          <Skeleton h={12} className="flex-1 max-sm:hidden" />
          <Skeleton h={12} w="14%" />
        </div>
      ))}
    </div>
  );
}

function Figures() {
  return (
    <Paper withBorder className="flex gap-6 px-4 py-3">
      {times(4).map((i) => (
        <div key={i} className="flex-1 space-y-2 py-1 max-sm:nth-[n+3]:hidden">
          <Skeleton h={10} w="60%" />
          <Skeleton h={18} w="80%" />
        </div>
      ))}
    </Paper>
  );
}

// Stands in for a whole page while it loads, in the shape of the page that is coming.
export function PageSkeleton({ href }: { href?: string }) {
  const t = useTranslations("shared");
  const pathname = usePathname();
  const kind = pageKind(href ?? pathname);
  return (
    <div role="status" className="flex min-w-0 flex-col gap-5">
      <span className="sr-only">{t("loading")}</span>
      <div aria-hidden className="flex flex-col gap-5">
        {kind === "record" && (
          <Paper withBorder className="space-y-4 p-4 xl:px-5">
            <Skeleton h={28} w="min(20rem, 70%)" />
            <div className="flex gap-8 border-t pt-4">
              {times(4).map((i) => <Skeleton key={i} h={28} w={96} className="max-sm:nth-[n+3]:hidden" />)}
            </div>
          </Paper>
        )}
        <Skeleton h={40} w="min(26rem, 100%)" />
        {kind === "list" ? <><Skeleton h={36} w="min(24rem, 100%)" /><Rows count={8} /></> : <Figures />}
        {kind !== "list" && (
          <div className="grid gap-4 lg:grid-cols-2">
            {times(2).map((i) => <Paper key={i} withBorder className="space-y-4 p-4"><Skeleton h={16} w="40%" /><Skeleton h={150} /></Paper>)}
          </div>
        )}
        {kind === "overview" && <Rows count={4} />}
      </div>
    </div>
  );
}
