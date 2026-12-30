"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { setUiVersion } from "./set-ui-version";
import { uiVersions, type UiVersion } from "./version";

interface UiSwitchProps {
  current: UiVersion;
  className?: string;
}

export function UiSwitch({ current, className }: UiSwitchProps) {
  const t = useTranslations("common.ui");
  const [pending, setPending] = useState(false);

  async function change(version: UiVersion) {
    if (version === current) return;
    setPending(true);
    try {
      await setUiVersion(version);
      // A full load swaps the whole UI and lets the wizard warn about unsaved input.
      window.location.reload();
    } finally {
      setPending(false);
    }
  }

  return (
    <div role="group" aria-label={t("label")} aria-busy={pending} className={cn("inline-flex h-9 shrink-0 rounded-lg border bg-muted p-0.5", className)}>
      {uiVersions.map((version) => (
        <button
          key={version}
          type="button"
          disabled={pending}
          aria-pressed={version === current}
          onClick={() => void change(version)}
          className="flex-1 cursor-pointer rounded-md px-2.5 text-sm font-medium whitespace-nowrap text-ink-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-wait aria-pressed:bg-primary aria-pressed:text-primary-foreground"
        >
          {t(version)}
        </button>
      ))}
    </div>
  );
}
