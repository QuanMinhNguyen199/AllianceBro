import { useSearchParams } from "next/navigation";
import { basePath } from "@/demo/variant";

export function useCallbackUrl(): string {
  const requested = useSearchParams().get("callbackUrl");
  // Same-site paths only; "//host" and "/\\host" would leave the site.
  return basePath + (requested?.startsWith("/") && !requested.startsWith("//") && !requested.includes("\\") ? requested : "/");
}
