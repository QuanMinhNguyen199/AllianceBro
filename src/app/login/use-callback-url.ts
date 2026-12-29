import { useSearchParams } from "next/navigation";

export function useCallbackUrl(): string {
  const requested = useSearchParams().get("callbackUrl");
  // Same-origin paths only; "//host" and "/\\host" would leave the site.
  return requested?.startsWith("/") && !requested.startsWith("//") && !requested.includes("\\") ? requested : "/";
}
