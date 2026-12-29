import { requestKey, type ReviewRequest } from "./review-queue";

const examples = {
  "DEM-2026-0006:1:2": {
    reviewer: "Trần Minh Trí", paid: 2029, cancelled: [] as string[],
    years: [
      [0, 0, 0, 0], [0, 198, -198, -198], [210, 45, 165, -33], [160, 45, 115, 82], [0, 45, -45, 37],
    ],
  },
  "DEM-2026-0005:1:3": {
    reviewer: "Trần Minh Trí", paid: 2028, cancelled: Array<string>(3).fill("Nguyễn Thị Tú Anh"),
    years: [
      [0, 141, -141, -141], [110, 287, -177, -318], [420, 10, 410, 92], [0, 10, -10, 82], [0, 10, -10, 72],
    ],
  },
};
export function financeExample(item: ReviewRequest) {
  const key = requestKey(item);
  return key === "DEM-2026-0006:1:2" || key === "DEM-2026-0005:1:3" ? examples[key] : undefined;
}

export function cashFlow(item: ReviewRequest) {
  const forecast = item.plan.run?.forecast;
  const sample = forecast === "retention" ? examples["DEM-2026-0005:1:3"]
    : forecast === "home" ? examples["DEM-2026-0006:1:2"] : undefined;
  if (sample) return {
    paid: sample.paid, currency: item.form.currency,
    years: sample.years.map((values, i) => ({ year: 2026 + i, values })),
  };
  const chatbot = forecast === "chatbot";
  // Demo cash flows in thousands. No client-side currency conversion or NPV calculation.
  const values = chatbot
    ? [[0, 0, 0, 0], [0, 242.32, -242.32, -242.32], [100, 90, 10, -232.32],
      [200, 90, 110, -122.32], [342, 90, 252, 129.68]]
    : [[0, 0, 0, 0], [12, 27, -15, -15], [21, 3, 18, 3], [21, 3, 18, 21], [0, 0, 0, 21]];
  return { currency: item.plan.run?.currency ?? item.form.currency, paid: chatbot ? 2030 : 2028,
    years: values.map((values, i) => ({ year: 2026 + i, values })) };
}

export function ownershipCost(item: ReviewRequest) {
  if (!item.plan.simulated) return;
  switch (item.plan.run?.forecast) {
    case "retention": return { total: 457717, year: 2027, amount: 286815 };
    case "chatbot": return { total: 512320, year: 2027, amount: 242320 };
    case "standard": return { total: 33000, year: 2027, amount: 27000 };
  }
}
