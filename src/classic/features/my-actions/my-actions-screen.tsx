"use client";

import Link from "next/link";
import { useTranslations } from "@/classic/i18n";
import { LoadingState } from "@/classic/components/shared/feedback/loading-state";
import { useMe } from "@/lib/me";
import { getMenu } from "@/classic/lib/nav";
import { cn } from "@/lib/utils";
import { queues } from "@/features/my-actions/model";
import { useMyActions } from "./provider";
import { OpenTasks } from "./open-tasks";

export function MyActionsScreen() {
  const t = useTranslations();
  const { data: me } = useMe();
  const actions = useMyActions();
  const menu = getMenu(me);

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-lg border bg-card p-4 sm:p-6 xl:px-7 xl:pb-7">
        <h1 className="mb-5 text-card-title font-semibold">{t("actions.today")}</h1>
        {actions ? (
          <div className="grid grid-cols-1 gap-1.5 min-[370px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {queues.map((key) => {
              const count = actions.counts[key];
              if (count === undefined) return null;
              const target = menu.find((entry) => entry.label === key);
              const style = cn(
                "flex min-w-0 flex-col gap-2 rounded-lg border px-3 py-3 sm:px-5",
                count > 0 && "border-selected-border bg-selected",
                target && "hover:bg-row-hover focus-visible:outline-2 focus-visible:outline-ring",
              );
              const content = (
                <>
                  <span className={`mb-1 text-page-title font-semibold ${count > 0 ? "text-primary" : "text-muted-foreground"}`}>
                    {count}
                  </span>
                  <span className="font-semibold">{t(`actions.${key}`)}</span>
                  <span className="mt-auto text-muted-foreground">{t(`actions.${key}Hint`)}</span>
                </>
              );
              return target ? (
                <Link key={key} className={style} href={target.href}>{content}</Link>
              ) : (
                <div key={key} className={style} title={t("menu.planned")}>{content}</div>
              );
            })}
          </div>
        ) : (
          <p className="text-muted-foreground">{t("actions.pending")}</p>
        )}
      </section>
      {actions && (actions.tasksReady ? <OpenTasks tasks={actions.tasks} complete={actions.complete} /> : <LoadingState />)}
    </div>
  );
}
