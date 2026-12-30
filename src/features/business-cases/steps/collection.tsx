import { useId, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button, TextInput, Textarea } from "@mantine/core";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { AppDialog } from "@/components/shared/overlays/app-dialog";
import { PagedTable } from "./paged-table";
import { type DataTableColumn } from "@/components/shared/data-table/data-table";
import { RowMenu, RowOpener } from "@/components/shared/data-table/row-actions";
import { ConfirmDialog } from "@/components/shared/feedback/confirm-dialog";
import { DatePicker } from "@/components/shared/forms/date-picker";
import { FormSelect, type FormOption } from "@/components/shared/forms/form-select";

export const panel = "min-w-0 space-y-4 rounded-lg border bg-card p-4 lg:p-5";
export const heading = "text-card-title font-semibold";
// Short values stay on one line; the leading free-text column may wrap and wide tables scroll in their own frame.
export const tableText = "[&_:is(td,th)]:px-3 [&_td]:whitespace-nowrap [&_td:first-child]:min-w-48 [&_td:first-child]:whitespace-normal";

type Item = { id: string } & Record<string, string>;
interface Field<T> {
  key: keyof T & string;
  label: string;
  type?: "date" | "number" | "textarea" | "integer";
  options?: FormOption[];
  optional?: boolean;
  placeholder?: string;
  wide?: boolean;
}

interface CollectionProps<T extends Item> {
  title: string;
  add: string;
  locked: boolean;
  rows: T[];
  columns: DataTableColumn<T>[];
  // Names the row for its menu; the first column opens it for editing unless that column already opens something.
  nameOf: (row: T) => string;
  opensItself?: boolean;
  blank: T;
  fields: (value: T) => Field<T>[];
  onSave: (value: T) => void;
  onDelete: (value: T) => void;
  validate?: (value: T) => string | undefined;
  preventDelete?: (value: T) => string | undefined;
  change?: (next: T, key: keyof T) => T;
  tools?: ReactNode;
  children?: ReactNode;
  disabled?: boolean;
}

export function Collection<T extends Item>(props: CollectionProps<T>) {
  const { title, add, columns, nameOf, rows, locked, disabled, blank, fields, onSave, onDelete } = props;
  const t = useTranslations("businessCases");
  const formId = useId();
  const [draft, setDraft] = useState<T>();
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<T>();
  const [blocked, setBlocked] = useState("");

  function open(value: T) {
    setError("");
    setBlocked("");
    setDraft(value);
  }
  const actions: DataTableColumn<T> = {
    id: "actions", header: t("actions"), hideHeader: true, align: "right", className: "w-px",
    cell: (row) => (
      <RowMenu
        context={nameOf(row)}
        items={[
          { label: t("edit"), icon: <Pencil aria-hidden />, onClick: () => open(row) },
          { label: t("remove"), icon: <Trash2 aria-hidden />, danger: true, onClick: () => {
            const message = props.preventDelete?.(row);
            setBlocked(message ?? "");
            if (!message) setRemoving(row);
          } },
        ]}
      />
    ),
  };
  const [first, ...others] = columns;
  const editable = [
    props.opensItself ? first : { ...first, cell: (row: T) => <RowOpener aria-haspopup="dialog" onClick={() => open(row)}>{first.cell(row)}</RowOpener> },
    ...others,
    actions,
  ];

  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className={heading + " mr-auto"}>{title}</h2>
        {props.tools}
        {!locked && disabled && <span className="text-sm text-muted-foreground">{t("projectFirst")}</span>}
        {!locked && <Button variant="default" disabled={disabled} onClick={() => open(blank)} leftSection={<Plus />}>
          {add}
        </Button>}
      </div>
      {blocked && <p role="alert" className="text-destructive">{blocked}</p>}
      <PagedTable caption={title} columns={locked ? columns : editable} rows={rows} getRowId={(row) => row.id}
        className={tableText} />
      {props.children}
      {draft && !locked && (
        <AppDialog size="40rem" onClose={() => setDraft(undefined)} title={draft.id ? t("edit") + " · " + title : add}>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            const value = { ...draft, id: draft.id || crypto.randomUUID() };
            if (fields(value).some((field) => !field.optional && !value[field.key].trim())) return setError(t("required"));
            const issue = props.validate?.(value);
            if (issue) return setError(issue);
            onSave(value);
            setDraft(undefined);
          }}>
            {fields(draft).map(({ key, label, type, options, optional, placeholder, wide }) => {
              const change = (value: string) => {
                const next = { ...draft, [key]: value };
                setError("");
                setDraft(props.change?.(next, key) ?? next);
              };
              const id = formId + "-" + key;
              const input = {
                id, name: key, value: draft[key], required: !optional,
                onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(event.target.value),
              };
              return (
                <div key={key} className={"min-w-0 space-y-1.5 text-sm " + (wide || type === "textarea" ? "sm:col-span-2" : "")}>
                  <label htmlFor={id} className="block font-medium">{label}{!optional && " *"}</label>
                  {options ? (
                    <FormSelect id={id} name={key} options={options} value={draft[key]} onValueChange={change}
                      required={!optional} clearable={optional} placeholder={placeholder ?? t("select")}
                      clearLabel={key === "project" ? placeholder : undefined} />
                  ) : type === "date" ? (
                    <DatePicker id={id} name={key} value={draft[key]} onValueChange={change} required={!optional} className="rounded-lg bg-card" />
                  ) : type === "textarea" ? <Textarea {...input} classNames={{ input: "min-h-20" }} /> : (
                    <TextInput
                      {...input}
                      type={type === "integer" ? "number" : type ?? "text"}
                      min={type === "integer" ? 1 : type === "number" ? 0.01 : undefined}
                      step={type === "number" ? "any" : undefined}
                    />
                  )}
                </div>
              );
            })}
            {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
            <div className="flex justify-end gap-3 border-t pt-4 sm:col-span-2">
              <Button variant="default" onClick={() => setDraft(undefined)}>{t("cancel")}</Button>
              <Button type="submit">{t("saveLine")}</Button>
            </div>
          </form>
        </AppDialog>
      )}
      <ConfirmDialog open={!!removing} onOpenChange={(value) => { if (!value) setRemoving(undefined); }}
        title={t("confirmDelete")} description={title} destructive confirmLabel={t("remove")}
        onConfirm={() => { if (removing) onDelete(removing); setRemoving(undefined); }} />
    </section>
  );
}
