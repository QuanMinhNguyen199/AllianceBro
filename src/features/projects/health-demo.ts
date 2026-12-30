import { healthCauses } from "@/lib/health";
import type { ProjectRow } from "./model";
import { buildDemoStatus } from "./status-demo";
import type { ProjectStatus } from "./status-model";

// Sample data as the new UI shows it, until ppm-api sends the causes and texts without colour names.
// The demo files themselves stay as they are because the classic UI reads them.

const WORDS: [RegExp, string][] = [
  // The project has its own column next to this text.
  [/^Báo cáo tình trạng gần nhất của .+ là (?=Đỏ$|Vàng$)/, "Báo cáo gần nhất là "],
  [/ là Đỏ$/, ": Cần can thiệp"],
  [/ là Vàng$/, ": Cần theo dõi"],
  [/cao nhất Critical$/, "cao nhất Nghiêm trọng"],
  [/cao nhất High$/, "cao nhất Cao"],
  [/cao nhất Medium$/, "cao nhất Trung bình"],
];

export const reword = <T>(data: T): T =>
  JSON.parse(JSON.stringify(data), (_, value) => (typeof value === "string" ? WORDS.reduce((text, [from, to]) => text.replace(from, to), value) : value));

const rank = { RED: 1, AMBER: 2, GREEN: 3 } as const;

// The sample report of a project with a draft disagrees with the status in the project lists; here the lists win.
export function demoStatus(code: string, health: ProjectRow["health"]): ProjectStatus {
  const status = reword(buildDemoStatus(code));
  if (!status.latest || !health) return status;
  const published = status.history.filter((report) => !report.draft);
  const before = published[1]?.rag.overall;
  const moved = before ? rank[health] - rank[before] : 0;
  return {
    ...status,
    latest: {
      ...status.latest,
      rag: { ...status.latest.rag, overall: health },
      change: { ...status.latest.change, overall: !before ? "FIRST" : moved > 0 ? "BETTER" : moved < 0 ? "WORSE" : "SAME" },
    },
    history: status.history.map((report) => (report === published[0] ? { ...report, rag: { ...report.rag, overall: health } } : report)),
  };
}

export const withCauses = <P extends Pick<ProjectRow, "code" | "health">>(projects: P[]) =>
  projects.map((project) => {
    const report = demoStatus(project.code, project.health).latest;
    return { ...project, healthCauses: report ? healthCauses(report.rag) : [] };
  });
