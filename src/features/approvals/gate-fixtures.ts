import type { Line } from "@/features/business-cases/plan";

type Resource = [string, string, number, number, number];
export type GateLine = Pick<Line, "name" | "amount" | "type" | "recurrence"> & { unit?: string };
type Sample = {
  lines?: { costs: GateLine[]; benefits: GateLine[] };
  npv: number; project: number; costs: number; benefits: number; months?: number;
  resources: Resource[];
};

export const samples: Record<string, Sample> = {
  "DEM-261224-TEST01:3:1": {
    npv: 52893, project: 175320, costs: 337000, benefits: 642000, months: 51,
    lines: {
      costs: [
        { name: "INFRA - Azure hosting for chatbot", recurrence: "monthly", type: "hosting", amount: "1500" },
        { name: "SUP - L2 support after go-live", recurrence: "annual", type: "maintenance", amount: "30000" },
        { name: "LIC - Chatbot platform licence (SaaS)", recurrence: "annual", type: "license", amount: "24000" },
        { name: "NIT-ADM - Contact-centre training on chatbot handover", recurrence: "once", type: "services", amount: "12000" },
      ],
      benefits: [
        { name: "Fewer claim status calls", recurrence: "annual", type: "saving", amount: "150000" },
        { name: "Avoided contact-centre hiring", recurrence: "once", type: "avoided", amount: "90000" },
        { name: "Average handling time reduction", recurrence: "annual", type: "kpi", unit: "percentage", amount: "25" },
        { name: "Customer satisfaction (CSAT)", recurrence: "annual", type: "kpi", unit: "score", amount: "4.3" },
        { name: "Retire legacy IVR licence", recurrence: "monthly", type: "saving", amount: "2000" },
        { name: "Upsell from chatbot quote hand-off", recurrence: "annual", type: "revenue", amount: "60000" },
      ],
    },
    resources: [
      ["Test Lead/QA Manager · Medior", "IT", 60, 735, 44100],
      ["Business/Systems Analyst · Medior", "IT", 60, 1242, 74520],
      ["DevOps/Simulation Engineer · Medior", "IT", 180, 315, 56700],
    ],
  },
  "DEM-2026-0004:1:2": {
    npv: -90961, project: 598000, costs: 278300, benefits: 825000,
    resources: [
      ["CX Strategist - Senior", "Non-IT", 17, 2208, 37536],
      ["Service Designer - Medior", "Non-IT", 53, 1472, 78016],
      ["Market Researcher - Junior", "Non-IT", 45, 874, 45448],
      ["MarTech Architect - Senior", "IT", 51, 2392, 121992],
      ["Data Engineer - Senior", "IT", 118, 1656, 195408],
      ["Marketing Automation Specialist - Medior", "IT", 104, 1150, 119600],
    ],
  },
};
