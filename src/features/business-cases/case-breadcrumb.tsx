"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { inboxUrl } from "./model";

export function CaseBreadcrumb() {
  const path = usePathname();
  const params = useSearchParams();
  const t = useTranslations();
  return (
    <>
      <span className="hidden text-sm font-normal text-primary md:inline">
        <Link href={inboxUrl(params)} className="hover:underline">{t("nav.inbox")}</Link>
        <span aria-hidden className="mx-3">›</span>
      </span>
      {path.endsWith("/new") || path.endsWith("/edit") ? t("demands.case") : t("businessCases.detail")}
    </>
  );
}
