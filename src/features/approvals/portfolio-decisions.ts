import type { Task } from "@/features/my-actions/model";
import type { PortfolioProposal } from "@/features/portfolio/what-if";

export type Verdict = "confirm" | "reject";
export interface PortfolioState {
  decisions: Record<string, { result: Verdict; at: string }>;
  completed: string[];
}
export const emptyState: PortfolioState = { decisions: {}, completed: [] };

export function readBoardState(raw: string | null): PortfolioState {
  try {
    const data = JSON.parse(raw ?? "null");
    if (!data?.decisions || typeof data.decisions !== "object" || !Array.isArray(data.completed)) return emptyState;
    const decisions = Object.fromEntries(Object.entries<PortfolioState["decisions"][string]>(data.decisions)
      .filter(([, d]) => (d?.result === "confirm" || d?.result === "reject") && Number.isFinite(Date.parse(d.at))));
    return { decisions, completed: data.completed.filter((id: unknown) => typeof id === "string") };
  } catch {
    return emptyState;
  }
}

export function resolveProposal(state: PortfolioState, proposals: PortfolioProposal[], id: string, result: Verdict, at: string) {
  if (state.decisions[id] || !proposals.some(p => p.id === id)) return;
  return { ...state, decisions: { ...state.decisions, [id]: { result, at } } };
}

const assignments = [
  ["caseReview", "caseOwner"], ["planReview", "controller"],
  ["budgetReview", "controller"], ["teamReview", "resourceManager"],
] as const;

export function boardQueue(proposals: PortfolioProposal[], state: PortfolioState) {
  const pending: PortfolioProposal[] = [];
  const tasks: Task[] = [];
  const seen = new Set<string>();
  const completed = new Set(state.completed);
  for (const proposal of proposals) {
    if (seen.has(proposal.id)) continue;
    seen.add(proposal.id);
    const decision = state.decisions[proposal.id];
    if (!decision) pending.push(proposal);
    if (decision?.result !== "confirm") continue;
    const due = new Date(decision.at);
    due.setUTCDate(due.getUTCDate() + 5);
    for (const [kind, role] of assignments) {
      const id = "board-" + proposal.id + "-" + kind;
      if (!completed.has(id)) tasks.push({ id, kind, role, project: proposal.code, due: due.toISOString(), proposalId: proposal.id });
    }
  }
  return { pending, tasks };
}

export const overviewUrl = (code: string) => "/projects?project=" + encodeURIComponent(code);
