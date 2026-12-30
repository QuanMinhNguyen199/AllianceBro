import { useId, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { PagedTable } from "./paged-table";
import { type DataTableColumn } from "@/components/shared/data-table/data-table";
import { ConfirmDialog } from "@/components/shared/feedback/confirm-dialog";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/shared/forms/date-picker";
import { FormSelect, type FormOption } from "@/components/shared/forms/form-select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const panel = "min-w-0 space-y-4 rounded-lg border bg-card p-4 lg:p-5";
export const heading = "text-card-title font-semibold";
// Short values stay on one line; the leading free-text column may wrap and wide tables scroll in their own frame.
export const tableText = "[&_:is(td,th)]:px-3 [&_td]:py-3 [&_td]:whitespace-nowrap [&_td:first-child]:min-w-48 [&_td:first-child]:whitespace-normal";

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
  const { title, add, columns, rows, locked, disabled, blank, fields, onSave, onDelete } = props;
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
    id: "actions", header: t("actions"), align: "center", className: "w-24",
    cell: (row) => (
      <div className="flex justify-center gap-1">
        <Button type="button" variant="ghost" size="icon" aria-label={t("edit")} title={t("edit")} onClick={() => open(row)}>
          <Pencil />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="text-destructive" aria-label={t("remove")} title={t("remove")}
          onClick={() => {
            const message = props.preventDelete?.(row);
            setBlocked(message ?? "");
            if (!message) setRemoving(row);
          }}>
          <Trash2 />
        </Button>
      </div>
    ),
  };

  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className={heading + " mr-auto"}>{title}</h2>
        {props.tools}
        {!locked && <Button type="button" variant="outline" disabled={disabled} onClick={() => open(blank)}>
          <Plus />{add}
        </Button>}
      </div>
      {blocked && <p role="alert" className="text-destructive">{blocked}</p>}
      <PagedTable caption={title} columns={locked ? columns : [...columns, actions]} rows={rows} getRowId={(row) => row.id}
        className={tableText} />
      {props.children}
      {draft && !locked && (
        <Dialog.Root open onOpenChange={(value) => { if (!value) setDraft(undefined); }}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-black/35" />
            <Dialog.Content aria-describedby={undefined} className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[min(40rem,94vw)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border bg-card p-5 shadow-xl">
              <div className="mb-5 flex items-center justify-between">
                <Dialog.Title className={heading}>{draft.id ? t("edit") + " · " + title : add}</Dialog.Title>
                <Dialog.Close aria-label={t("cancel")}><X className="size-5" /></Dialog.Close>
              </div>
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
                      ) : type === "textarea" ? <Textarea {...input} className="min-h-20 bg-card" /> : (
                        <Input {...input} type={type === "integer" ? "number" : type ?? "text"}
                          min={type === "integer" ? 1 : type === "number" ? 0.01 : undefined}
                          step={type === "number" ? "any" : undefined} className="h-control bg-card" />
                      )}
                    </div>
                  );
                })}
                {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
                <div className="flex justify-end gap-3 border-t pt-4 sm:col-span-2">
                  <Dialog.Close asChild><Button type="button" variant="outline">{t("cancel")}</Button></Dialog.Close>
                  <Button type="submit">{t("saveLine")}</Button>
                </div>
              </form>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
      <ConfirmDialog open={!!removing} onOpenChange={(value) => { if (!value) setRemoving(undefined); }}
        title={t("confirmDelete")} description={title} destructive confirmLabel={t("remove")}
        onConfirm={() => { if (removing) onDelete(removing); setRemoving(undefined); }} />
    </section>
  );
}
