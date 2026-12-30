import Classic from "@/classic/app/layout";
import { versioned } from "@/ui-version/server";
import Modern from "./shell";

export default versioned(Classic, Modern);
