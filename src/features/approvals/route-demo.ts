// Power Apps shows no recorded gate decisions for this locked demo case.
export const route = (["architecture", "businessOwner", "finance", "board"] as const)
  .map((gate) => ({ gate, approved: false }));

export const canSkipArchitecture = route[0]?.gate === "architecture";
export function approvalRoute(plan: { skipArchitecture?: boolean }) {
  return canSkipArchitecture && plan.skipArchitecture ? route.slice(1) : route;
}
