"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { boardQueue, emptyState, readBoardState, resolveProposal, type PortfolioState, type Verdict } from "@/features/approvals/portfolio-decisions";
import { usePortfolioProposals } from "@/features/portfolio/mutations";
import type { PortfolioProposal } from "@/features/portfolio/what-if";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";
import { buildFundingQueue } from "@/features/finance/board-funding";
import { FundingContext } from "@/features/finance/funding-context";
import { useFundingDecisions } from "@/features/finance/mutations";
import { useCases } from "@/features/business-cases/use-cases";
import { gates, reviewCases } from "@/features/approvals/review-queue";
import type { Demand } from "@/features/demands/model";
import { getOpenTasks, type MyActions } from "./model";

interface ActionsState extends MyActions {
  tasksReady: boolean;
  // False while a queue is still loading, when a count may be lower than it really is.
  countsReady: boolean;
  complete: (id: string) => boolean;
  portfolio: PortfolioState;
  pending: PortfolioProposal[] | undefined;
  resolve: (id: string, result: Verdict) => boolean;
}

const ActionsContext = createContext<ActionsState | null>(null);

export function useMyActions() {
  return useContext(ActionsContext);
}

export function MyActionsProvider({ data, demands, children }: { data: MyActions | null; demands: Demand[] | null; children: ReactNode }) {
  const { data: me } = useMe();
  const { rows, drafts } = useCases(demands);
  const { decisions } = useFundingDecisions();
  if (!data || !me || !can(me, "ppm.access")) return children;
  const counts = { ...data.counts };
  const cases = rows ? reviewCases(rows, drafts) : [];
  const readCases = can(me, "demand.read") && can(me, "business-case.read");
  const funding = !can(me, "finance.funding.read") ? undefined
    : !decisions || (readCases && !rows) ? null
    : buildFundingQueue(readCases ? cases : [], decisions, me.user.name);
  const queuesReady = funding !== null && (!readCases || !!rows);
  counts.funding = funding?.overview.summary.awaitingCount;
  if (rows) {
    for (const key of ["architecture", "owner", "finance", "board"] as const) {
      const { stage, permission } = gates[key];
      counts[key === "finance" ? "financeReview" : key] = can(me, permission) && can(me, "business-case.read")
        ? cases.filter(({ current }) => current === stage).length : 0;
    }
  }
  return (
    <FundingContext.Provider value={funding}>
      <DemoSession key={me.user.id} user={me.user.id} queuesReady={queuesReady} allowed={can(me, gates.board.permission) && readCases} data={{ ...data, counts }}>
        {children}
      </DemoSession>
    </FundingContext.Provider>
  );
}

function DemoSession({ data, children, user, allowed, queuesReady }: { queuesReady: boolean; user: string; allowed: boolean; data: MyActions; children: ReactNode }) {
  const client = useQueryClient();
  const proposals = usePortfolioProposals();
  const key = "ppm:demo:board:v2:" + user;
  const { data: portfolio } = useQuery<PortfolioState>({
    queryKey: [key], staleTime: Infinity,
    queryFn: () => {
      try {
        return readBoardState(sessionStorage.getItem(key));
      } catch { /* Storage is unavailable. */ }
      return emptyState;
    },
  });
  const state = portfolio ?? emptyState;
  function save(next?: PortfolioState) {
    if (!next || !portfolio || client.getQueryData([key]) !== portfolio) return false;
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
      client.setQueryData([key], next);
      return true;
    } catch { return false; }
  }
  function resolve(id: string, result: Verdict) {
    return allowed && save(resolveProposal(state, proposals ?? [], id, result, new Date().toISOString()));
  }
  const queue = boardQueue(proposals ?? [], state);
  const pending = allowed && proposals && portfolio ? queue.pending : undefined;
  const counts = { ...data.counts };
  if (allowed) counts.board = (counts.board ?? 0) + queue.pending.length;
  const tasksReady = !!portfolio && !!proposals;
  const tasks = [...getOpenTasks(data.tasks, state.completed), ...queue.tasks];
  function complete(id: string) {
    if (!tasksReady || !tasks.some(task => task.id === id)) return false;
    return save({ ...state, completed: [...state.completed, id] });
  }
  return (
    <ActionsContext.Provider value={{ counts, countsReady: queuesReady && tasksReady, tasks, tasksReady, complete, portfolio: state, pending, resolve }}>
      {children}
    </ActionsContext.Provider>
  );
}
