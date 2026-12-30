import Classic from "@/classic/app/login/page";
import { versioned } from "@/ui-version/server";
import Modern from "./screen";

export default versioned(Classic, Modern);
