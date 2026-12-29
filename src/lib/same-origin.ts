import "server-only";
import { env } from "@/lib/env";

export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (origin !== null) return origin === new URL(env("NEXTAUTH_URL")).origin;
  return req.headers.get("sec-fetch-site") === "same-origin";
}
