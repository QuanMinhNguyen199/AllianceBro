import { Check, Clock, X } from "lucide-react";
import { useTranslations } from "@/classic/i18n";
import type { ReviewRequest } from "@/features/approvals/review-queue";

export const decisionTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short",
});

export function ApprovalTrail({ item, reviewer }: { item: ReviewRequest; reviewer: string }) {
  const b = useTranslations("businessCases");
  const t = useTranslations("approvals");
  const entries = [
    [b("architecture"), item.decision],
    [b("gateName", { number: 1, name: b("businessOwner") }), item.ownerDecision],
    [b("gateName", { number: 2, name: b("finance") }), item.financeDecision],
    [b("gateName", { number: 3, name: b("board") }), item.boardDecision],
  ] as const;
  return <ol className="divide-y text-sm">
    {entries.map(([label, decision], i) => {
      if (!decision && i !== 3) return null;
      const stopped = decision?.result === "rejected" || decision?.result === "returned" || decision?.result === "return";
      const Icon = !decision ? Clock : stopped ? X : Check;
      const tone = !decision ? "text-warning" : stopped ? "text-danger" : "text-success";
      return <li key={label} className="flex items-start gap-3 px-2 py-3">
        <Icon aria-hidden className={"size-5 shrink-0 " + tone} />
        <p className="min-w-0 flex-1 wrap-anywhere">
          {label} · {decision?.reviewer ?? reviewer}
          {decision && <> · <time dateTime={new Date(decision.at).toISOString()}>
            {decisionTime.format(decision.at).replace(", ", " ")}
          </time></>}
          {decision?.comment && <span className="whitespace-pre-wrap"> — {decision.comment}</span>}
        </p>
        <strong className={"max-w-[30%] text-right " + tone}>{t(decision?.result ?? "pendingStatus")}</strong>
      </li>;
    })}
  </ol>;
}
