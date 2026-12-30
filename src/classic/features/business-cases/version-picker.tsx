import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "@/classic/i18n";
import { ConfirmDialog } from "@/classic/components/shared/feedback/confirm-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import type { Step } from "@/features/business-cases/plan";
import { versionUrl, type CaseVersion } from "@/features/business-cases/versions";

interface Props {
  versions: CaseVersion[];
  code: string;
  revision: number;
  step: Step;
  dirty: boolean;
  editable: boolean;
}

export function VersionPicker({ versions, code, revision, step, dirty, editable }: Props) {
  const t = useTranslations("businessCases");
  const d = useTranslations("demands");
  const params = useSearchParams();
  const router = useRouter();
  const [requested, setRequested] = useState<CaseVersion>();
  const [pending, startTransition] = useTransition();

  function open(target: CaseVersion) {
    const url = versionUrl(params, code, step, target, editable);
    startTransition(() => router.replace(url));
  }

  return (
    <>
      <Select value={String(revision)} disabled={pending} onValueChange={value => {
        const target = versions.find(v => v.revision === Number(value));
        if (!target || target.revision === revision) return;
        if (dirty) setRequested(target);
        else open(target);
      }}>
        <SelectTrigger aria-label={t("chooseVersion")} className="max-w-full bg-card text-foreground shadow-none">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" align="start">
          {versions.map(({ revision: number, status }, index) => (
            <SelectItem key={number} value={String(number)}>
              V{number} · {d(status)}{index === 0 && " (" + t("latest") + ")"}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {pending && <span role="status">{t("openingVersion")}</span>}
      <ConfirmDialog open={!!requested} onOpenChange={value => { if (!value) setRequested(undefined); }}
        title={t("discard")} description={t("switchWarning", { version: requested?.revision ?? revision })}
        confirmLabel={t("discardAndSwitch")} destructive pending={pending}
        onConfirm={() => { if (requested) open(requested); }} />
    </>
  );
}
