"use client";

import { Table, type TableProps } from "@mantine/core";

// Every table scrolls inside this frame, so a wide table never widens the page.
export function TableFrame(props: TableProps) {
  return (
    <div className="relative w-full overflow-x-auto">
      <Table {...props} />
    </div>
  );
}
