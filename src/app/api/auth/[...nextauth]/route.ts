import NextAuth from "next-auth";
import type { NextRequest } from "next/server";
import { getAuthOptions } from "@/lib/auth/options";

export const dynamic = "force-dynamic";

// Options are built per request so env is read at runtime, not at build time.
const handler = (req: NextRequest, ctx: { params: Promise<{ nextauth: string[] }> }) =>
  NextAuth(getAuthOptions())(req, ctx);

export { handler as GET, handler as POST };
