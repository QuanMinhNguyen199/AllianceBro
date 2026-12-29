export const architectureChoices = {
  personalData: ["yes", "no", "notSure"],
  sourcing: ["buy", "build", "saas", "extendExisting"],
  hosting: ["cloud", "onPrem", "hybrid"],
} as const;

export const emptyArchitecture = {
  systems: "", integrations: "", personalData: "", dataNote: "", sourcing: "",
  hosting: "", product: "", security: "", reuse: "",
};

export type SolutionArchitecture = typeof emptyArchitecture;
export type ArchitectureChoice = keyof typeof architectureChoices;

export function architectureChanged(current = emptyArchitecture, saved = emptyArchitecture) {
  return (Object.keys(emptyArchitecture) as (keyof SolutionArchitecture)[]).some(key => current[key] !== saved[key]);
}
