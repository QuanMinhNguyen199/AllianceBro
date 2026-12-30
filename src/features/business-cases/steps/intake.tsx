"use client";

import { useTranslations } from "next-intl";
import { Select, TextInput, Textarea } from "@mantine/core";
import { currencies, portfolios } from "@/features/demands/demo";
import { units } from "../demo";
import { ArchitectureForm, type ArchitectureEditor } from "./architecture-form";
import type { Field, IntakeData } from "../model";

const options = {
  owner: Object.keys(units),
  sponsor: ["Demo Sponsor", ...Object.keys(units)],
  domain: ["P&C", "Life", "Health", "IT"],
  portfolio: [...portfolios, "Demo portfolio (made-up)"],
  result: ["KR-01 · Customer Experience", "KR-02 · Operational Efficiency"],
  currency: currencies,
  accounting: ["VAS", "Other"],
};

interface Props {
  data: IntakeData;
  errors?: Field[];
  architectureEditor?: ArchitectureEditor;
  onChange?: (data: IntakeData) => void;
}

export function Intake({ data, errors = [], onChange, architectureEditor }: Props) {
  const t = useTranslations("businessCases");
  function field(key: Field) {
    const props = {
      id: key, label: t(key), disabled: !onChange, required: key !== "result",
      error: errors.includes(key) && t("required"),
    };
    const set = (value: string) => onChange?.({ ...data, [key]: value });
    if (key === "name") return <TextInput {...props} value={data[key]} onChange={(event) => set(event.target.value)} />;
    if (key === "objective") return <Textarea {...props} value={data[key]} onChange={(event) => set(event.target.value)} classNames={{ input: "min-h-24" }} />;
    const choices = options[key].map((value) => ({ value, label: value === "Other" ? t("other") : value }));
    if (key === "result") choices.unshift({ value: "-", label: t("none") });
    return (
      <Select {...props} data={choices} value={data[key] || null} placeholder={t("select")}
        onChange={(value) => set(!value || value === "-" ? "" : value)} />
    );
  }

  return (
    <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]">
      <section className="min-w-0 space-y-4 rounded-lg border bg-card p-4 lg:p-5">
        <h2 className="text-card-title font-semibold">{t("responsibility")}</h2>
        {field("name")}
        <div className="grid gap-4 sm:grid-cols-2">
          {field("owner")}
          {field("sponsor")}
          <TextInput id="unit" label={t("unit")} readOnly value={units[data.owner] ?? ""} classNames={{ input: "border-transparent bg-muted" }} />
          {field("domain")}
        </div>
        {field("objective")}
      </section>
      <section className="min-w-0 space-y-4 rounded-lg border bg-card p-4 lg:p-5">
        <h2 className="text-card-title font-semibold">{t("strategy")}</h2>
        {field("portfolio")}
        {field("result")}
        {field("currency")}
        {field("accounting")}
      </section>
      {(!onChange || architectureEditor) && (
        <div className="min-w-0 lg:col-span-2">
          <ArchitectureForm value={data.architecture} editor={architectureEditor} />
        </div>
      )}
    </div>
  );
}
