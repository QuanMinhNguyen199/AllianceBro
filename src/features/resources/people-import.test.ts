import { describe, expect, it } from "vitest";
import { canImport, checkImportFile, MAX_IMPORT_BYTES, readImports, reportTotals, sampleReport, type ImportRecord } from "./people-import";

describe("checkImportFile", () => {
  it("accepts an .xlsx up to 10 MB", () => {
    expect(checkImportFile({ name: "nhan-su.XLSX", size: 58_000 })).toBeNull();
    expect(checkImportFile({ name: "nhan-su.xlsx", size: MAX_IMPORT_BYTES })).toBeNull();
  });

  it("rejects other types, empty files and large files", () => {
    expect(checkImportFile({ name: "nhan-su.csv", size: 100 })).toBe("type");
    expect(checkImportFile({ name: "nhan-su.xlsx", size: 0 })).toBe("empty");
    expect(checkImportFile({ name: "nhan-su.xlsx", size: MAX_IMPORT_BYTES + 1 })).toBe("size");
  });
});

describe("report", () => {
  it("adds up the rows to create, update and skip", () => {
    expect(reportTotals(sampleReport)).toEqual({ created: 7, updated: 3, skipped: 2 });
  });

  it("lets the import start only after a check without errors", () => {
    expect(canImport(null)).toBe(false);
    expect(canImport(sampleReport)).toBe(true);
    expect(canImport({ ...sampleReport, errors: [{ sheet: "People", row: 4, code: "kept", detail: "Role Code" }] })).toBe(false);
  });
});

describe("readImports", () => {
  const record: ImportRecord = { id: "i1", fileName: "nhan-su.xlsx", size: 58_000, by: "Nguyễn Văn An", at: "2026-12-28T09:00:00Z", created: 7, updated: 3, skipped: 2 };

  it("ignores broken storage", () => {
    expect(readImports("{")).toEqual([]);
    expect(readImports(JSON.stringify([record, { id: "x" }, null]))).toEqual([record]);
  });
});
