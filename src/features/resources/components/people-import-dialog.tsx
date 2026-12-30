"use client";

import { useState, type ReactNode } from "react";
import { Button, FileInput, Table } from "@mantine/core";
import { Download, Upload } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { TableFrame } from "@/components/shared/data-table/table-frame";
import { AppDialog } from "@/components/shared/overlays/app-dialog";
import { formatDateTime, formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { canImport, checkImportFile, peopleTemplate, reportTotals, sampleReport, type FileProblem, type ImportIssue, type ImportRecord, type ImportReport } from "../people-import";

interface PeopleImportDialogProps {
  imports: ImportRecord[];
  // returns false when nothing was saved
  onImport: (file: { name: string; size: number }, report: ImportReport) => boolean;
  onClose: () => void;
}

export function PeopleImportDialog({ imports, onImport, onClose }: PeopleImportDialogProps) {
  const t = useTranslations("resources.import");
  const locale = useLocale();
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<FileProblem | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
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
  }

  return (
    <AppDialog
      onClose={onClose}
      size="42rem"
      title={t("title")}
    >

      <Step title={t("step1")}>
        <div>
          <Button component="a" href={peopleTemplate} download variant="default" leftSection={<Download aria-hidden />}>
            {t("download")}
          </Button>
        </div>
      </Step>

      <Step title={t("step2")}>
        <FileInput
          label={t("fileLabel")}
          placeholder={t("chooseFile")}
          leftSection={<Upload aria-hidden className="size-4" />}
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          value={file}
          onChange={choose}
          error={problem && t(`fileProblem.${problem}`)}
        />
        {file && <p className="text-sm text-ink-secondary">{t("fileInfo", { name: file.name, size: formatNumber(file.size / 1024, locale, 0) })}</p>}
      </Step>

      <Step title={t("step3")}>
        <div>
          <Button
            variant="default"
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
            <TableFrame>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t("colSheet")}</Table.Th>
                  <Table.Th className="text-right">{t("colCreate")}</Table.Th>
                  <Table.Th className="text-right">{t("colUpdate")}</Table.Th>
                  <Table.Th className="text-right">{t("colSkip")}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {report.sheets.map((s) => (
                  <Table.Tr key={s.sheet}>
                    <Table.Td className="font-medium">{s.sheet}</Table.Td>
                    <Table.Td className="text-right tabular-nums">{s.create}</Table.Td>
                    <Table.Td className="text-right tabular-nums">{s.update}</Table.Td>
                    <Table.Td className="text-right tabular-nums">{s.skip}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </TableFrame>
            {report.errors.length > 0 && <Issues title={t("errorsTitle")} items={report.errors.map(issue)} className="text-danger" />}
            {report.warnings.length > 0 && <Issues title={t("warningsTitle")} items={report.warnings.map(issue)} className="text-ink-secondary" />}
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
          <ul className="flex flex-col gap-1 text-sm text-ink-secondary">
            {imports.slice(0, 5).map((r) => (
              <li key={r.id}>{t("historyLine", { date: formatDateTime(r.at, locale), name: r.fileName, by: r.by, created: r.created, updated: r.updated })}</li>
            ))}
          </ul>
        )}
      </section>

      <div>
        <Button className="float-right" variant="default" onClick={onClose} size="md">
          {t("close")}
        </Button>
      </div>
    </AppDialog>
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
