import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import styles from "./portfolio-flow.module.css";

const STAGES = ["demand", "approval", "funding", "delivery"] as const;

// Illustration only: proposals enter on the left, some stop at each gate, the rest become projects.
const PROPOSALS = 27;
const APPROVED = [1, 3, 5, 8, 10, 12, 14, 16, 19, 21, 23, 25];
const FUNDED = [3, 10, 14, 19, 23];
const HIGHLIGHTED = 14;

// Percentages of the panel. `half` is half the thickness of a proposal that gets this far.
const ENTRY = { x: 0, top: 3, bottom: 97, half: 0.1 };
const APPROVAL = { x: 25, top: 12, bottom: 88, half: 0.3 };
const FUNDING = { x: 50, top: 22, bottom: 78, half: 1 };
const STOP_BEFORE_GATE = 4;

type Gate = typeof ENTRY;
type Point = { x: number; y: number; half: number };

// Proposals that stop end between their neighbours that pass, so no line crosses another.
function heightAt(gate: Gate, passed: number[], proposal: number): number {
  const gap = (gate.bottom - gate.top) / (passed.length - 1);
  const after = passed.findIndex((other) => other >= proposal);
  if (passed[after] === proposal) return gate.top + after * gap;
  if (after === 0) return gate.top - gap / 2;
  if (after === -1) return gate.bottom + gap / 2;
  const share = (proposal - passed[after - 1]) / (passed[after] - passed[after - 1]);
  return gate.top + (after - 1 + share) * gap;
}

function ribbon(points: Point[]): string {
  const edge = (line: Point[], side: 1 | -1) =>
    line
      .slice(1)
      .map((to, i) => {
        const from = line[i];
        const middle = (from.x + to.x) / 2;
        const [y0, y1] = [from.y + side * from.half, to.y + side * to.half];
        return `C${middle} ${y0} ${middle} ${y1} ${to.x} ${y1}`;
      })
      .join("");
  const back = points.toReversed();
  return `M${points[0].x} ${points[0].y - points[0].half}${edge(points, -1)}L${back[0].x} ${back[0].y + back[0].half}${edge(back, 1)}Z`;
}

const FLOW = Array.from({ length: PROPOSALS }, (_, proposal) => {
  const all = Array.from({ length: PROPOSALS }, (_, i) => i);
  const approved = APPROVED.includes(proposal);
  const funded = FUNDED.includes(proposal);
  const reach = (gate: Gate, passed: number[], passes: boolean): Point => ({
    x: passes ? gate.x : gate.x - STOP_BEFORE_GATE,
    y: heightAt(gate, passed, proposal),
    half: passes ? gate.half : ENTRY.half,
  });

  const points = [reach(ENTRY, all, true), reach(APPROVAL, APPROVED, approved)];
  if (approved) points.push(reach(FUNDING, FUNDED, funded));
  const last = points[points.length - 1];
  if (funded) points.push({ ...last, x: 101 });

  return {
    d: ribbon(points),
    stop: funded ? null : `M${last.x} ${last.y}h0`,
    className: cn(proposal === HIGHLIGHTED && "text-chart-5", !funded && (approved ? "opacity-70" : "opacity-50")),
  };
});

export function PortfolioFlow({ className }: { className?: string }) {
  const t = useTranslations("common");

  return (
    <section
      aria-label={t("flow.label")}
      className={cn("flex min-w-0 flex-col overflow-hidden bg-primary text-primary-foreground", className)}
    >
      <p className="hidden max-w-[17em] px-12 pt-12 text-4xl leading-tight font-semibold text-balance lg:block xl:px-16 xl:pt-16 xl:text-[2.75rem]">
        {t("flow.tagline")}
      </p>
      <div className="relative min-h-0 flex-1 lg:mt-8">
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className={cn("absolute inset-0 size-full", styles.flow)}
        >
          {FLOW.map(({ d, stop, className }) => (
            <g key={d} fill="currentColor" stroke="currentColor" className={className}>
              <path d={d} vectorEffect="non-scaling-stroke" />
              {stop && <path d={stop} strokeLinecap="round" vectorEffect="non-scaling-stroke" className="stroke-5 lg:stroke-[7px]" />}
            </g>
          ))}
        </svg>
      </div>
      <ol className="hidden grid-cols-4 pt-6 pb-10 text-base font-medium lg:grid">
        {STAGES.map((stage) => (
          <li key={stage} className="px-3 first:pl-12 xl:first:pl-16">
            {t(`flow.${stage}`)}
          </li>
        ))}
      </ol>
    </section>
  );
}
