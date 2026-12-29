// Illustrative API responses for the local mock only. No financial calculations in the client.
export const groups = [
  { name: "Engineering & Development", roles: ["Software Engineer", "Solution Architect"] },
  { name: "Testing & Quality Assurance", roles: ["QA Engineer", "Test Lead"] },
  { name: "Data & Analytics", roles: ["Data Analyst", "Data Engineer"] },
  { name: "Project Management", roles: ["Project Manager", "Business Analyst"] },
];
export const rates = [
  { name: "Junior · Vietnam", value: 180 },
  { name: "Senior · Vietnam", value: 320 },
  { name: "Senior · Germany", value: 780 },
];
export const exampleDiscount = 0.08;

export const exampleQuote = [
  { rate: "Senior · Vietnam", effort: "15", amount: 4800 },
  { rate: "Junior · Vietnam", effort: "20", amount: 3600 },
];
// Match complete sets of resource inputs to sample totals supplied by the fixture.
export function deliveryQuote(rows: { rate: string; effort: string }[]) {
  const keys = rows.map((row) => exampleQuote.findIndex((q) => q.rate === row.rate && q.effort === row.effort)).sort();
  if (keys.length === 1) return exampleQuote[keys[0]]?.amount;
  const totals: Record<string, number> = { "0,1": 8400, "0,0": 9600, "1,1": 7200 };
  return totals[keys.join(",")];
}

export const budgetCurrencies = ["EUR", "USD", "VND"];

export const costTypes = {
  it: ["license", "hosting", "maintenance", "depreciation"],
  nonIT: ["services", "other"],
} as const;
