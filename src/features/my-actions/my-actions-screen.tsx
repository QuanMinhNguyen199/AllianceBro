"use client";

import { useTranslations } from "next-intl";
import { LoadingState } from "@/components/shared/feedback/loading-state";
import { useMyActions } from "./provider";
import { OpenTasks } from "./open-tasks";

export function MyActionsScreen() {
  const t = useTranslations();
  const actions = useMyActions();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="sr-only">{t("actions.today")}</h1>
      {!actions && <p className="text-muted-foreground">{t("actions.pending")}</p>}
      {actions && (actions.tasksReady ? <OpenTasks tasks={actions.tasks} complete={actions.complete} /> : <LoadingState />)}
    </div>
  );
}
