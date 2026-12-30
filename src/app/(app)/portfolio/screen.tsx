"use client";

import { NoAccess } from "@/components/no-access";
import { PortfolioDashboard } from "@/features/portfolio/portfolio-dashboard-screen";
import { applyBoardConfirmations, demoDeferral, demoPortfolioDashboard } from "@/features/portfolio/dashboard-demo";
import { reword, withCauses } from "@/features/projects/health-demo";
import { useProposals } from "@/features/portfolio/mutations";
import { useMyActions } from "@/features/my-actions/provider";
import { applyBoardResults, applyProposals } from "@/features/portfolio/what-if";
import { useMe } from "@/lib/me";
import { can } from "@/lib/permissions";

const sample = { ...reword(demoPortfolioDashboard), projects: withCauses(reword(demoPortfolioDashboard.projects)) };

export default function PortfolioPage() {
  const { data: me } = useMe();
  const actions = useMyActions();
  const { proposals, propose } = useProposals();
  if (!can(me, "portfolio.read")) return <NoAccess />;

  // shortcut: sample data plus this session's Board proposals and decisions until ppm-api exposes GET /portfolio/dashboard
  const writable = !!proposals && can(me, "portfolio.decide");
  const decisions = actions?.portfolio.decisions ?? {};
  // the Board decides the sample deferral too, see usePortfolioProposals
  const queue = applyBoardResults(applyProposals(sample, proposals ?? []), decisions);
  return (
    <PortfolioDashboard
      data={applyBoardConfirmations(queue, [...(proposals ?? []), demoDeferral], decisions)}
      onPropose={writable ? (code, input) => propose(code, input, me?.user.name ?? "") : undefined}
    />
  );
}
