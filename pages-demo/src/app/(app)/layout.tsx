import { Suspense, type ReactNode } from "react";
import Classic from "@/classic/app/layout";
import { versioned } from "@/ui-version/server";
import Modern from "./shell";

const Shell = versioned(Classic, Modern);

// Screens read the query string, which a static page only knows in the browser.
export default function Layout({ children }: { children: ReactNode }) {
  return <Suspense><Shell>{children}</Shell></Suspense>;
}
