import { architectureChoices, emptyArchitecture, type SolutionArchitecture } from "@/features/business-cases/architecture";
import type { criteria } from "./workflow";

type Key = keyof SolutionArchitecture;

// Which part of the submitted architecture answers which checklist criterion.
const sources: Record<typeof criteria[number], { needed: readonly Key[]; extra?: Key }> = {
  applications: { needed: ["systems"] },
  interfaces: { needed: ["integrations"] },
  privacy: { needed: ["personalData"], extra: "dataNote" },
  technology: { needed: ["sourcing", "hosting"], extra: "product" },
  security: { needed: ["security"] },
  reuse: { needed: ["reuse"] },
};

function read(value: SolutionArchitecture, key: Key) {
  const text = value[key].trim();
  // A choice this version does not know counts as missing.
  if (key in architectureChoices && !(architectureChoices[key as keyof typeof architectureChoices] as readonly string[]).includes(text)) return "";
  return text;
}

export const architectureEmpty = (value: SolutionArchitecture = emptyArchitecture) =>
  (Object.keys(emptyArchitecture) as Key[]).every((key) => !read(value, key));

export function architectureInfo(criterion: typeof criteria[number], value: SolutionArchitecture = emptyArchitecture) {
  const { needed, extra } = sources[criterion];
  const given = [...needed, ...(extra ? [extra] : [])].map((key) => ({ key, text: read(value, key) })).filter(({ text }) => text);
  return { given, missing: needed.filter((key) => !read(value, key)) };
}
