import Classic from "@/classic/app/portfolio/analytics/page";
import { versioned } from "@/ui-version/server";
import Modern from "./screen";

export default versioned(Classic, Modern);
