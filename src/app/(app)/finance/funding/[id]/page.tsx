import Classic from "@/classic/app/finance/funding/[id]/page";
import { versioned } from "@/ui-version/server";
import Modern from "./screen";

export default versioned(Classic, Modern);
