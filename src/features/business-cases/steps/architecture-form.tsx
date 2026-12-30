import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Select, TextInput, Textarea } from "@mantine/core";
import { architectureChoices, emptyArchitecture, type ArchitectureChoice, type SolutionArchitecture } from "../architecture";

export interface ArchitectureEditor {
  onChange: (value: SolutionArchitecture) => void;
  onSave: (value: SolutionArchitecture) => boolean;
}

interface Props {
  value?: SolutionArchitecture;
  editor?: ArchitectureEditor;
}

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
    const props = {
      id, label: t(key), value: value[key], placeholder: editor ? undefined : "—", readOnly: !editor,
      classNames: { input: editor ? undefined : "border-transparent bg-muted" },
    };
    return key === "product"
      ? <TextInput {...props} onChange={e => update(key, e.target.value)} />
      : <Textarea {...props} onChange={e => update(key, e.target.value)} />;
  }

  function select(key: ArchitectureChoice) {
    const data = architectureChoices[key].map(option => ({ value: option as string, label: t(`options.${option}`) }));
    if (value[key]) data.push({ value: "-", label: t("clearSelection") });
    return (
      <Select id={"architecture-" + key} label={t(key)} data={data} value={value[key] || null} disabled={!editor}
        placeholder={editor ? b("select") : "—"} onChange={next => update(key, !next || next === "-" ? "" : next)} />
    );
  }

  return (
    <section aria-labelledby="architecture-title" className="min-w-0 space-y-4 rounded-lg border bg-card p-4 lg:p-5">
      <h2 id="architecture-title" className="text-card-title font-semibold">{t("title")}</h2>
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
          <Button variant="default" className="min-w-36" onClick={() => setNotice(editor.onSave(value) ? "saved" : "failed")} size="md">{t("save")}</Button>
        </div>
      )}
    </section>
  );
}
