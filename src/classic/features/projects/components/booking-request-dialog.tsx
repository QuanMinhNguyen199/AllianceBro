"use client";

import { useId, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/classic/components/ui/dialog";
import { DatePicker } from "@/classic/components/shared/forms/date-picker";
import { Input } from "@/classic/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/classic/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/classic/components/ui/table";
import { Textarea } from "@/classic/components/ui/textarea";
import { EMPTY_VALUE, formatMoney, formatNumber } from "@/lib/formatters";
import { bookedPercent, requestDays, validateRequest, type BookingRequestInput, type Candidate, type RequestError } from "@/features/projects/booking-request";
import type { Booking } from "@/features/projects/resource-model";

interface BookingRequestDialogProps {
  code: string;
  candidates: Candidate[];
  estimateRoles: string[];
  bookings: Booking[];
  // returns false when nothing was saved
  onRequest: (input: BookingRequestInput) => boolean;
  onClose: () => void;
}

export function BookingRequestDialog({ code, candidates, estimateRoles, bookings, onRequest, onClose }: BookingRequestDialogProps) {
  const t = useTranslations("projects.resources");
  const locale = useLocale();
  const ids = { role: useId(), from: useId(), to: useId(), pct: useId(), reason: useId() };
  const roles = [...new Set(candidates.map((c) => c.role))];
  const [role, setRole] = useState(roles[0] ?? "");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [allocation, setAllocation] = useState(50);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const inEstimate = estimateRoles.includes(role);
  const datesValid = !!from && !!to && to >= from;
  const people = candidates.filter((c) => c.role === role);

  // an active booking or request on this project that overlaps the window
  const alreadyRequested = (c: Candidate) => datesValid && bookings.some((b) => b.status !== "DECLINED" && b.person === c.person && b.from <= to && (b.until ?? "9999-12-31") >= from);

  const errorText = (e: RequestError, c: Candidate) =>
    e.kind === "over"
      ? t("request.error.over", { person: c.person, used: e.used, free: e.free })
      : e.kind === "reason"
        ? t("request.error.reason", { role })
        : t(`request.error.${e.kind}`);

  function request(c: Candidate) {
    const input: BookingRequestInput = { candidateId: c.id, role, from, to, allocation, reason: inEstimate ? "" : reason.trim() };
    const error = validateRequest(input, c, inEstimate);
    if (error) return setMessage({ ok: false, text: errorText(error, c) });
    setMessage(onRequest(input) ? { ok: true, text: t("request.sent", { person: c.person }) } : { ok: false, text: t("request.failed") });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("request.title", { code })}</DialogTitle>
          <DialogDescription>{t("request.hint")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field id={ids.role} label={t("request.fieldRole")}>
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger id={ids.role} className="h-control w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {roles.map((r) => (
                  <SelectItem key={r} value={r}>
                    {estimateRoles.includes(r) ? r : `${r} · ${t("request.outsideTag")}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id={ids.from} label={t("request.fieldFrom")}>
            <DatePicker id={ids.from} value={from} onValueChange={value => setFrom(value)} />
          </Field>
          <Field id={ids.to} label={t("request.fieldTo")}>
            <DatePicker id={ids.to} value={to} onValueChange={value => setTo(value)} />
          </Field>
          <Field id={ids.pct} label={t("request.fieldAllocation")}>
            <Input
              id={ids.pct}
              type="number"
              min={1}
              max={100}
              value={allocation}
              onChange={(e) => setAllocation(Number(e.target.value) || 0)}
              className="h-control tabular-nums"
            />
          </Field>
        </div>
        {datesValid && allocation > 0 && (
          <p className="text-caption text-ink-secondary">{t("request.daysNote", { days: formatNumber(requestDays({ from, to, allocation }), locale) })}</p>
        )}
        {!inEstimate && (
          <Field id={ids.reason} label={t("request.fieldReason")}>
            <Textarea id={ids.reason} rows={2} value={reason} placeholder={t("request.reasonPlaceholder")} onChange={(e) => setReason(e.target.value)} />
          </Field>
        )}

        {people.length === 0 ? (
          <p className="text-body text-ink-secondary">{t("request.noCandidates")}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("request.colPerson")}</TableHead>
                <TableHead>{t("request.colType")}</TableHead>
                <TableHead className="text-right">{t("request.colRate")}</TableHead>
                <TableHead className="text-right">{t("request.colBooked")}</TableHead>
                <TableHead className="text-right">{t("request.colAction")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {people.map((c) => {
                const used = datesValid ? bookedPercent(c, from, to) : null;
                const done = alreadyRequested(c);
                return (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.person}</TableCell>
                    <TableCell>{t(c.external ? "external" : "internal")}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatMoney(c.dayRate, "EUR", locale)}</TableCell>
                    <TableCell className={used !== null && used + allocation > 100 ? "text-right tabular-nums text-danger" : "text-right tabular-nums"}>
                      {used === null ? EMPTY_VALUE : `${used}%`}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant={done ? "outline" : "default"} disabled={done} onClick={() => request(c)}>
                        {t(done ? "request.requested" : "request.request")}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        {message && (
          <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-body text-success" : "text-body text-danger"}>
            {message.text}
          </p>
        )}
        <p className="text-caption text-muted-foreground">{t("request.demoNote")}</p>
      </DialogContent>
    </Dialog>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-body font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}
