"use client";

import { useTranslations } from "@/classic/i18n";
import { Input } from "@/classic/components/ui/input";
import { Textarea } from "@/classic/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { currencies, portfolios } from "@/features/demands/demo";
import { units } from "@/features/business-cases/demo";
import { ArchitectureForm, type ArchitectureEditor } from "./architecture-form";
import type { Field, IntakeData } from "@/features/business-cases/model";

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
    const invalid = errors.includes(key);
    const props = {
      id: key, value: data[key], disabled: !onChange, required: key !== "result",
      "aria-invalid": invalid, "aria-describedby": invalid ? key + "-error" : undefined,
      className: "w-full min-w-0 bg-muted border-transparent shadow-none h-control data-[size=default]:h-control disabled:opacity-100",
    };
    const set = (value: string) => onChange?.({ ...data, [key]: value });
    return (
      <div className="min-w-0 space-y-1.5">
        <label className="block text-sm font-medium" htmlFor={key}>
          {t(key)}{props.required && <span aria-hidden> *</span>}
        </label>
        {key === "name" ? (
          <Input {...props} placeholder={t("text")} onChange={(event) => set(event.target.value)} />
        ) : key === "objective" ? (
          <Textarea {...props} className={props.className + " min-h-24"} placeholder={t("text")} onChange={(event) => set(event.target.value)} />
        ) : (
          <Select value={data[key]} disabled={!onChange} required={props.required}
            onValueChange={(value) => set(value === "-" ? "" : value)}>
            <SelectTrigger id={key} aria-required={props.required} aria-invalid={invalid}
              aria-describedby={props["aria-describedby"]} className={props.className}>
              <SelectValue placeholder={t(key === "owner" || key === "sponsor" ? "person" : key === "result" ? "keyResult" : "select")} />
            </SelectTrigger>
            <SelectContent position="popper">
              {key === "result" && <SelectItem value="-">{t("none")}</SelectItem>}
              {options[key].map((value) => (
                <SelectItem key={value} value={value}>{value === "Other" ? t("other") : value}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {invalid && <p className="text-sm text-destructive" id={key + "-error"}>{t("required")}</p>}
      </div>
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
          <div className="space-y-1.5">
            <label htmlFor="unit" className="block text-sm font-medium">{t("unit")}</label>
            <Input id="unit" className="h-control border-transparent bg-workspace shadow-none" readOnly
              value={units[data.owner] ?? ""} placeholder={t("auto")} />
          </div>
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
        <p className="text-sm text-muted-foreground">{t("note")}</p>
      </section>
      {(!onChange || architectureEditor) && (
        <div className="min-w-0 lg:col-span-2">
          <ArchitectureForm value={data.architecture} editor={architectureEditor} />
        </div>
      )}
    </div>
  );
}
