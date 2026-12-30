"use client";

import { useId, type ReactNode } from "react";
import { Button, Radio, Textarea } from "@mantine/core";
import { noOrphan } from "@/lib/no-orphan";
import { cn } from "@/lib/utils";

interface DecisionFormProps<T extends string> {
  title: string;
  options: readonly { value: T; label: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
  comment: string;
  onCommentChange: (comment: string) => void;
  // Leave out when the chosen result takes no reason: the field is then not shown.
  commentLabel?: string;
  commentRequired: boolean;
  // What still blocks the chosen result. Keep it specific to that choice; empty means ready to submit.
  missing?: string;
  // What happens once a ready decision is submitted.
  outcome?: string;
  error?: string;
  submitLabel: string;
  onSubmit: () => void;
  disabled?: boolean;
  // Shown between the title and the choices, e.g. checklist progress.
  before?: ReactNode;
  // Shown between the choices and the comment.
  children?: ReactNode;
}

// One decision: pick a result, say why, see what is missing or what comes next, then confirm with the only main button.
export function DecisionForm<T extends string>({
  title, options, value, onChange, comment, onCommentChange, commentLabel, commentRequired,
  missing, outcome, error, submitLabel, onSubmit, disabled = false, before, children,
}: DecisionFormProps<T>) {
  const id = useId();
  const line = missing || outcome;
  return (
    <div className="space-y-4 text-sm">
      <h2 id={id + "title"} className="text-card-title font-semibold">{title}</h2>
      {before}
      <div role="radiogroup" aria-labelledby={id + "title"} className="grid gap-2">
        {options.map((option) => (
          <label key={option.value} className={cn(
            "flex min-h-10 items-center gap-3 rounded-lg border px-3 py-2",
            disabled ? "text-muted-foreground" : "cursor-pointer hover:bg-row-hover",
            value === option.value && "border-primary bg-selected font-medium",
          )}>
            <Radio name={id} value={option.value} checked={value === option.value} disabled={disabled} onChange={() => onChange(option.value)} />
            {option.label}
          </label>
        ))}
      </div>
      {children}
      {commentLabel && <Textarea
        label={commentLabel}
        required={commentRequired}
        withAsterisk={false}
        disabled={disabled}
        value={comment}
        onChange={(event) => onCommentChange(event.currentTarget.value)}
        classNames={{ input: "min-h-24" }}
      />}
      <div className="space-y-2">
        <p id={id + "line"} role="status" className={cn("empty:hidden", missing ? "font-medium text-warning" : "text-ink-secondary")}>{line && noOrphan(line)}</p>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <Button aria-describedby={line ? id + "line" : undefined} disabled={disabled || !value || !!missing} onClick={onSubmit} size="md" fullWidth>{submitLabel}</Button>
      </div>
    </div>
  );
}
