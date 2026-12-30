"use client";

import { useId, useState, type ReactNode } from "react";
import { Download } from "lucide-react";
import { useLocale, useTranslations } from "@/classic/i18n";
import { Button } from "@/classic/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/classic/components/ui/dialog";
import { Input } from "@/classic/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/classic/components/ui/table";
import { formatDateTime, formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { canImport, checkImportFile, peopleTemplate, reportTotals, sampleReport, type FileProblem, type ImportIssue, type ImportRecord, type ImportReport } from "@/features/resources/people-import";

interface PeopleImportDialogProps {
  imports: ImportRecord[];
  // returns false when nothing was saved
  onImport: (file: { name: string; size: number }, report: ImportReport) => boolean;
  onClose: () => void;
}

export function PeopleImportDialog({ imports, onImport, onClose }: PeopleImportDialogProps) {
  const t = useTranslations("resources.import");
  const locale = useLocale();
  const fileId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<FileProblem | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  // a new key clears the file input after an import
  const [inputKey, setInputKey] = useState(0);
  const totals = report ? reportTotals(report) : null;
  const issue = (i: ImportIssue) => t(`issue.${i.code}`, { sheet: i.sheet, row: i.row, detail: i.detail });

  function choose(next: File | null) {
    setFile(next);
    setProblem(next ? checkImportFile(next) : null);
    setReport(null);
    setMessage(null);
  }

  function runImport() {
    if (!file || !report || !totals) return;
    if (!onImport(file, report)) return setMessage({ ok: false, text: t("failed") });
    setMessage({ ok: true, text: t("imported", { name: file.name, ...totals }) });
    setFile(null);
    setReport(null);
    setInputKey((k) => k + 1);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto wrap-anywhere sm:max-w-2xl sm:p-6 [&_section_button]:h-control [&_section_a]:h-control">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("hint")}</DialogDescription>
        </DialogHeader>

        <Step title={t("step1")}>
          <p className="text-caption text-ink-secondary">{t("step1Hint")}</p>
          <div>
            <Button asChild variant="outline">
              <a href={peopleTemplate} download>
                <Download aria-hidden />
                {t("download")}
              </a>
            </Button>
          </div>
        </Step>

        <Step title={t("step2")}>
          <label htmlFor={fileId} className="text-body font-medium">
            {t("fileLabel")}
          </label>
          <Input
            key={inputKey}
            id={fileId}
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(e) => choose(e.target.files?.[0] ?? null)}
            aria-invalid={!!problem}
            className="h-control"
          />
          {file && <p className="text-caption text-ink-secondary">{t("fileInfo", { name: file.name, size: formatNumber(file.size / 1024, locale, 0) })}</p>}
          {problem && (
            <p role="alert" className="text-body text-danger">
              {t(`fileProblem.${problem}`)}
            </p>
          )}
        </Step>

        <Step title={t("step3")}>
          <div>
            <Button
              variant="outline"
              disabled={!file || !!problem}
              onClick={() => {
                setReport(sampleReport);
                setMessage(null);
              }}
            >
              {t("check")}
            </Button>
          </div>
          {report && (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("colSheet")}</TableHead>
                    <TableHead className="text-right">{t("colCreate")}</TableHead>
                    <TableHead className="text-right">{t("colUpdate")}</TableHead>
                    <TableHead className="text-right">{t("colSkip")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.sheets.map((s) => (
                    <TableRow key={s.sheet}>
                      <TableCell className="font-medium">{s.sheet}</TableCell>
                      <TableCell className="text-right tabular-nums">{s.create}</TableCell>
                      <TableCell className="text-right tabular-nums">{s.update}</TableCell>
                      <TableCell className="text-right tabular-nums">{s.skip}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {report.errors.length > 0 && <Issues title={t("errorsTitle")} items={report.errors.map(issue)} className="text-danger" />}
              {report.warnings.length > 0 && <Issues title={t("warningsTitle")} items={report.warnings.map(issue)} className="text-ink-secondary" />}
              <p className="text-caption text-ink-secondary">{t("sampleNote")}</p>
            </>
          )}
        </Step>

        <Step title={t("step4")}>
          <div>
            <Button disabled={!file || !canImport(report)} onClick={runImport}>
              {totals ? t("import", { count: totals.created + totals.updated }) : t("importIdle")}
            </Button>
          </div>
          {message && (
            <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-body text-success" : "text-body text-danger"}>
              {message.text}
            </p>
          )}
        </Step>

        <section className="flex flex-col gap-1.5 text-body">
          <h3 className="font-semibold">{t("historyTitle")}</h3>
          {imports.length === 0 ? (
            <p className="text-ink-secondary">{t("historyEmpty")}</p>
          ) : (
            <ul className="flex flex-col gap-1 text-caption text-ink-secondary">
              {imports.slice(0, 5).map((r) => (
                <li key={r.id}>{t("historyLine", { date: formatDateTime(r.at, locale), name: r.fileName, by: r.by, created: r.created, updated: r.updated })}</li>
              ))}
            </ul>
          )}
        </section>

        <p className="text-caption text-muted-foreground">{t("demoNote")}</p>
        <div>
          <Button className="float-right h-control" variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-2 rounded-lg border p-3">
      <h3 className="text-body font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Issues({ title, items, className }: { title: string; items: string[]; className: string }) {
  return (
    <div className="flex flex-col gap-1 text-body">
      <p className="font-medium">{title}</p>
      <ul className={cn("list-disc space-y-0.5 pl-5 text-caption", className)}>
        {items.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </div>
  );
}
