"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Select } from "@mantine/core";
import { ListFilter } from "lucide-react";
import { Pagination } from "@/components/shared/data-table/pagination";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/data-table";
import { FlaggedDate } from "@/components/shared/display/flagged-date";
import { getTaskPage, pageSize, type Task, type TaskRole } from "./model";

interface OpenTasksProps {
  tasks: Task[];
  complete: (id: string) => boolean;
}

export function OpenTasks({ tasks, complete }: OpenTasksProps) {
  const t = useTranslations("actions");
  const format = useFormatter();
  const today = new Intl.DateTimeFormat("en-CA").format(useNow({ updateInterval: 60_000 }));
  const section = useRef<HTMLElement>(null);
  const [role, setRole] = useState<TaskRole | "">("");
  const [requested, setRequested] = useState(1);
  const [notice, setNotice] = useState<{ project: string; saved: boolean }>();
  const [roles] = useState(() => Array.from(new Set(tasks.map((task) => task.role))));
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(undefined), 3500);
    return () => clearTimeout(timeout);
  }, [notice]);

  function taskTitle({ kind, project }: Task) {
    return t(kind, { project });
  }

  const { page, rows, total } = getTaskPage(tasks, role, requested);

  function changePage(next: number) {
    setRequested(next);
    section.current?.scrollIntoView({ block: "start" });
    section.current?.focus({ preventScroll: true });
  }

  const columns: DataTableColumn<Task>[] = [
    {
      id: "task",
      header: t("task"),
      className: "font-medium md:w-[55%] max-md:w-full",
      cell: taskTitle,
    },
    ...(role ? [] : [{ id: "role", header: t("role"), className: "whitespace-nowrap", cell: (task: Task) => t(task.role) }]),
    {
      id: "due",
      header: t("due"),
      className: "whitespace-nowrap tabular-nums",
      cell: ({ due }) => due ? (
        <FlaggedDate
          date={format.dateTime(new Date(due), { day: "2-digit", month: "2-digit", year: "numeric" })}
          {...(due < today ? { status: t("overdue"), tone: "danger" } : {})}
        />
      ) : "—",
    },
    {
      id: "done",
      header: t("operation"),
      className: "w-px max-md:w-auto max-md:ml-auto",
      cell: (task) => (
        <Button
          variant="default"
          aria-label={t("done") + " · " + t(task.kind, { project: task.project })}
          onClick={() => {
            setNotice({ project: task.project, saved: complete(task.id) });
          }}
        >
          {t("done")}
        </Button>
      ),
    },
  ];

  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-labelledby="open-tasks"
      className="outline-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 py-4">
        <h2 id="open-tasks" className="text-card-title font-semibold">{t("open")}</h2>
        <Select
          aria-label={t("role")}
          className="w-52 max-w-full"
          leftSection={<ListFilter aria-hidden className="size-4" />}
          data={[{ value: "ALL", label: t("all") }, ...roles.map((value) => ({ value, label: t(value) }))]}
          value={role || "ALL"}
          onChange={(value) => {
            setRole(roles.find((item) => item === value) ?? "");
            setRequested(1);
          }}
        />
      </div>
      <DataTable
        caption={t("open")}
        getRowId={(task) => task.id}
        rows={rows}
        columns={columns}
        empty={<p className="p-6 text-center text-muted-foreground">{t("empty")}</p>}
        className="max-md:[&_thead]:sr-only max-md:[--cell-hover:transparent] max-md:[&_tbody_tr]:rounded-lg max-md:[&_tbody_tr]:px-3 max-md:[&_tbody_tr:hover]:bg-row-hover max-md:[&_tbody_tr]:flex max-md:[&_tbody_tr]:h-auto
          max-md:[&_tbody_tr]:flex-wrap max-md:[&_tbody_tr]:items-center max-md:[&_tbody_tr]:gap-x-3
          max-md:[&_tbody_tr]:py-2 max-md:[&_tbody_tr>td]:px-0 max-md:[&_tbody_tr>td]:py-1"
      />
      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={changePage}
      />
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-5 z-20 flex justify-center">
        {notice && (
          <span className={"rounded-lg px-4 py-2 shadow-md " + (notice.saved
            ? "bg-primary text-primary-foreground" : "border border-danger-border bg-danger-subtle text-danger")}>
            {t(notice.saved ? "completed" : "saveFailed", { project: notice.project })}
          </span>
        )}
      </div>
    </section>
  );
}
