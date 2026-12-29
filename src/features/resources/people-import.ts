// shortcut: hand-written until ppm-api exposes the people and roles import (a file upload over HTTP, see
// CLAUDE.md). The API reads and checks the workbook; until then the check returns a sample report.

export const peopleTemplate = "/templates/ppm-import-people.xlsx";
export const MAX_IMPORT_BYTES = 10 * 1024 * 1024;

export type FileProblem = "type" | "empty" | "size";

// What the browser checks before sending the file: an .xlsx that is not empty and at most 10 MB.
export function checkImportFile(file: { name: string; size: number }): FileProblem | null {
  if (!file.name.toLowerCase().endsWith(".xlsx")) return "type";
  if (file.size === 0) return "empty";
  return file.size > MAX_IMPORT_BYTES ? "size" : null;
}

export type ImportSheet = "Roles" | "People";

export interface SheetCounts {
  sheet: ImportSheet;
  create: number;
  update: number;
  skip: number;
}

export interface ImportIssue {
  sheet: ImportSheet;
  row: number;
  // updated: the key exists and its filled cells update it; kept: an empty cell keeps the current value
  code: "updated" | "kept";
  // the key or the column the issue is about
  detail: string;
}

export interface ImportReport {
  sheets: SheetCounts[];
  errors: ImportIssue[];
  warnings: ImportIssue[];
}

// shortcut: a fixed sample until the API returns the report of the uploaded file.
export const sampleReport: ImportReport = {
  sheets: [
    { sheet: "Roles", create: 2, update: 1, skip: 1 },
    { sheet: "People", create: 5, update: 2, skip: 1 },
  ],
  errors: [],
  warnings: [
    { sheet: "People", row: 6, code: "updated", detail: "PER-002" },
    { sheet: "People", row: 9, code: "kept", detail: "Work Regime %" },
  ],
};

export const reportTotals = (report: ImportReport) => ({
  created: report.sheets.reduce((s, x) => s + x.create, 0),
  updated: report.sheets.reduce((s, x) => s + x.update, 0),
  skipped: report.sheets.reduce((s, x) => s + x.skip, 0),
});

// The import starts only after a check without errors.
export const canImport = (report: ImportReport | null) => !!report && report.errors.length === 0;

export interface ImportRecord {
  id: string;
  fileName: string;
  size: number;
  by: string;
  at: string;
  created: number;
  updated: number;
  skipped: number;
}

export function readImports(raw: string | null): ImportRecord[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter((r): r is ImportRecord => !!r && typeof r === "object" && typeof r.id === "string" && typeof r.fileName === "string" && Number.isFinite(Date.parse(r.at))) : [];
  } catch {
    return [];
  }
}
