"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ListFilter } from "lucide-react";
import { Pagination } from "@/classic/components/shared/data-table/pagination";
import { useFormatter, useTranslations } from "@/classic/i18n";
import { DataTable, type DataTableColumn } from "@/classic/components/shared/data-table/data-table";
import { Button } from "@/classic/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/classic/components/ui/dropdown-menu";
import { getTaskPage, pageSize, type Task, type TaskRole } from "@/features/my-actions/model";

const optionClass = "min-h-10 cursor-pointer pr-10 pl-3 data-[state=checked]:bg-accent data-[state=checked]:font-medium data-[state=checked]:text-primary";

interface OpenTasksProps {
  tasks: Task[];
  complete: (id: string) => boolean;
}

export function OpenTasks({ tasks, complete }: OpenTasksProps) {
  const t = useTranslations("actions");
  const format = useFormatter();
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
      className: "md:w-[40%] max-md:w-full",
      cell: (task) => (
        <>
          <div>{taskTitle(task)}</div>
          <div>{t(`${task.kind}Detail`, { project: task.project })}</div>
          {task.proposalId && <span className="text-caption text-muted-foreground">{task.proposalId}</span>}
        </>
      ),
    },
    {
      id: "project",
      header: t("project"),
      className: "whitespace-nowrap",
      cell: (task) => <span className="font-semibold text-primary">{task.project}</span>,
    },
    { id: "role", header: t("role"), className: "md:w-[17%]", cell: (task) => t(task.role) },
    {
      id: "due",
      header: t("due"),
      className: "md:w-[16%]",
      cell: ({ due }) => due ? (
        <time dateTime={due}>
          {t("date", { date: format.dateTime(new Date(due), { day: "2-digit", month: "short", year: "numeric" }) })}
        </time>
      ) : "—",
    },
    {
      id: "done",
      header: t("operation"),
      className: "w-px max-md:w-auto max-md:ml-auto",
      cell: (task) => (
        <Button
          variant="outline"
          className="min-w-32 border-primary text-primary hover:bg-selected hover:text-primary"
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
      className="rounded-lg border bg-card px-3 pb-2 outline-none sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 py-4">
        <h2 id="open-tasks" className="text-card-title font-semibold">{t("open")}</h2>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="group h-9 max-w-full min-w-0 shrink cursor-pointer gap-2 bg-card px-3 text-primary shadow-none data-[state=open]:border-primary data-[state=open]:bg-accent"
            >
              <ListFilter aria-hidden />
              <span className="sr-only">{t("role")}</span>
              <span className="truncate">{t(role || "all")}</span>
              <ChevronDown aria-hidden className="size-3.5 group-data-[state=open]:rotate-180" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={6}
            collisionPadding={12}
            aria-label={t("role")}
            className="w-max max-w-[calc(100vw-1.5rem)] rounded-xl p-1.5"
          >
            <DropdownMenuRadioGroup
              value={role}
              onValueChange={(value) => {
                setRole(roles.find((item) => item === value) ?? "");
                setRequested(1);
              }}
            >
              <DropdownMenuRadioItem className={optionClass} value="">{t("all")}</DropdownMenuRadioItem>
              <DropdownMenuSeparator className="mx-1 my-1.5" />
              {roles.map((value) => (
                <DropdownMenuRadioItem className={optionClass} key={value} value={value}>{t(value)}</DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <DataTable
        caption={t("open")}
        getRowId={(task) => task.id}
        rows={rows}
        columns={columns}
        empty={<p className="p-6 text-center text-muted-foreground">{t("empty")}</p>}
        className="max-md:[&_thead]:sr-only max-md:[&_tbody_tr]:flex max-md:[&_tbody_tr]:h-auto
          max-md:[&_tbody_tr]:flex-wrap max-md:[&_tbody_tr]:items-center max-md:[&_tbody_tr]:gap-x-3
          max-md:[&_tbody_tr]:py-2 max-md:[&_tbody_tr>td]:px-0 max-md:[&_tbody_tr>td]:py-1"
      />
      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        totalLabel={t("total", { total })}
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
