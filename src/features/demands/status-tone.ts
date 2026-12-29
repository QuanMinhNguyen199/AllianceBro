import type { StatusTone } from "@/components/shared/display/status-badge";
import type { Status } from "./model";

export const statusTone: Record<Status, StatusTone> = {
  Draft: "info", Returned: "warning", InReview: "review",
  Validated: "success", Rejected: "danger", Selected: "success",
};
