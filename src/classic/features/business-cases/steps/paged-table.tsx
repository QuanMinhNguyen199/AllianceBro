import { useState, type ComponentProps } from "react";
import { DataTable } from "@/classic/components/shared/data-table/data-table";
import { Pagination } from "@/classic/components/shared/data-table/pagination";

const pageSize = 10;

export function PagedTable<T>({ rows, ...props }: ComponentProps<typeof DataTable<T>>) {
  const [page, setPage] = useState(1);
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  if (current !== page) setPage(current);
  const start = (current - 1) * pageSize;
  return (
    <>
      <DataTable<T> {...props} rows={rows.slice(start, start + pageSize)} />
      {rows.length > pageSize && (
        <Pagination page={current} pageSize={pageSize} total={rows.length} onPageChange={setPage} />
      )}
    </>
  );
}
