import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { sessionCookieName } from "@/lib/auth/session";
import { env } from "@/lib/env";

function isPublic(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname === "/favicon.ico" ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/_next/")
  );
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();

  const cookieName = sessionCookieName();
  const token = await getToken({
    req,
    secret: env("SESSION_SECRET"),
    cookieName,
    secureCookie: cookieName.startsWith("__Secure-"),
  });

  const isExpired = token?.expiresAt ? Date.now() / 1000 >= token.expiresAt : false;
  if (token && !token.error && (!isExpired || token.refreshToken)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: { code: "SESSION_EXPIRED", message: "Phiên đăng nhập đã hết hạn." } },
      { status: 401 },
    );
  }

  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("callbackUrl", `${pathname}${search}`);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
