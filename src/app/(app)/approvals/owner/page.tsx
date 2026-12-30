import Classic from "@/classic/app/approvals/owner/page";
import { versioned } from "@/ui-version/server";
import Modern from "./screen";

export default versioned(Classic, Modern);
