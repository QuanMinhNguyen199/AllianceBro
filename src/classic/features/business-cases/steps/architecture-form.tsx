import { useState } from "react";
import { useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { Input } from "@/classic/components/ui/input";
import { Textarea } from "@/classic/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { architectureChoices, emptyArchitecture, type ArchitectureChoice, type SolutionArchitecture } from "@/features/business-cases/architecture";

export interface ArchitectureEditor {
  onChange: (value: SolutionArchitecture) => void;
  onSave: (value: SolutionArchitecture) => boolean;
}

interface Props {
  value?: SolutionArchitecture;
  editor?: ArchitectureEditor;
}

const control = "w-full min-w-0 border-transparent bg-muted shadow-none disabled:opacity-100";

export function ArchitectureForm({ value = emptyArchitecture, editor }: Props) {
  const t = useTranslations("businessCases.solution");
  const b = useTranslations("businessCases");
  const [notice, setNotice] = useState<"saved" | "failed">();

  function update(key: keyof SolutionArchitecture, next: string) {
    setNotice(undefined);
    editor?.onChange({ ...value, [key]: next });
  }

  function text(key: Exclude<keyof SolutionArchitecture, ArchitectureChoice>) {
    const id = "architecture-" + key;
    const props = { id, value: value[key], placeholder: editor ? t(`hints.${key}`) : "—", readOnly: !editor };
    return (
      <div className="min-w-0 space-y-1.5">
        <label htmlFor={id} className="block text-sm font-medium">{t(key)}</label>
        {key === "product" ? (
          <Input {...props} className={control + " h-control"} onChange={e => update(key, e.target.value)} />
        ) : (
          <Textarea {...props} className={control + " min-h-16"} onChange={e => update(key, e.target.value)} />
        )}
      </div>
    );
  }

  function select(key: ArchitectureChoice) {
    const id = "architecture-" + key;
    return (
      <div className="min-w-0 space-y-1.5">
        <label htmlFor={id} className="block text-sm font-medium">{t(key)}</label>
        <Select value={value[key]} disabled={!editor} onValueChange={next => update(key, next === "-" ? "" : next)}>
          <SelectTrigger id={id} className={control + " data-[size=default]:h-control"}>
            <SelectValue placeholder={editor ? b("select") : "—"} />
          </SelectTrigger>
          <SelectContent position="popper">
            {architectureChoices[key].map(option => (
              <SelectItem key={option} value={option}>{t(`options.${option}`)}</SelectItem>
            ))}
            {value[key] && (
              <>
                <SelectSeparator />
                <SelectItem value="-" className="text-muted-foreground">{t("clearSelection")}</SelectItem>
              </>
            )}
          </SelectContent>
        </Select>
      </div>
    );
  }

  return (
    <section aria-labelledby="architecture-title" className="min-w-0 space-y-4 rounded-lg border bg-card p-4 lg:p-5">
      <div className="space-y-1.5">
        <h2 id="architecture-title" className="text-card-title font-semibold">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {text("systems")}
        {text("integrations")}
        {select("personalData")}
        {text("dataNote")}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {select("sourcing")}
        {select("hosting")}
        {text("product")}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {text("security")}
        {text("reuse")}
      </div>
      {editor && (
        <div className="flex flex-wrap items-center justify-end gap-3">
          {notice === "saved" && <p role="status" className="text-sm text-success">{t("saved")}</p>}
          {notice === "failed" && <p role="alert" className="text-sm text-danger">{t("failed")}</p>}
          <Button type="button" variant="outline" className="h-control min-w-36 bg-card"
            onClick={() => setNotice(editor.onSave(value) ? "saved" : "failed")}>{t("save")}</Button>
        </div>
      )}
    </section>
  );
}
