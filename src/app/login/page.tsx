import Classic from "@/classic/app/login/page";
import { versioned } from "@/ui-version/server";
import Modern from "./screen";

// The sign-in method depends on env, which must be read at runtime.
export const dynamic = "force-dynamic";

export default versioned(Classic, Modern);
