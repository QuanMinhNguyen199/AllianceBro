import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { isMockLogin } from "@/lib/auth/mock-login";
import { sessionCookieName } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { isSameOrigin } from "@/lib/same-origin";

export const dynamic = "force-dynamic";

const NEXT_AUTH_COOKIE = /^(__Secure-|__Host-)?next-auth\./;

export function sanitizeRedirectPath(path: string | null | undefined): string {
  if (!path?.startsWith("/") || path.includes("\\")) return "/login";
  try {
    const parsed = new URL(path, "http://localhost");
    // "/..//evil.com" normalizes to the protocol-relative "//evil.com".
    if (parsed.origin !== "http://localhost" || parsed.pathname.startsWith("//")) return "/login";
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return "/login";
  }
}

// Covers the session cookie, its chunks and the other next-auth cookies the browser sent.
function clearCookies(req: NextRequest, res: NextResponse) {
  const sessionName = sessionCookieName();
  const names = new Set([sessionName]);
  for (const { name } of req.cookies.getAll()) {
    if (NEXT_AUTH_COOKIE.test(name)) names.add(name);
  }
  for (const name of names) {
    res.cookies.set(name, "", {
      path: "/",
      maxAge: 0,
      httpOnly: true,
      sameSite: "lax",
      secure: name.startsWith("__") || sessionName.startsWith("__Secure-"),
    });
  }
}

// Redirect only: the URL can carry the id_token, which page scripts must never be able to read.
function signedOut(req: NextRequest, url: URL) {
  const res = NextResponse.redirect(url, 303);
  clearCookies(req, res);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN_ORIGIN", message: "Yêu cầu không hợp lệ." } },
      { status: 403 },
    );
  }

  let next = req.nextUrl.searchParams.get("next");
  if (!next && req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) {
    next = new URLSearchParams(await req.text()).get("next");
  }

  const returnUrl = new URL(sanitizeRedirectPath(next), new URL(env("NEXTAUTH_URL")).origin);
  if (isMockLogin()) return signedOut(req, returnUrl);

  const cookieName = sessionCookieName();
  const token = await getToken({
    req,
    secret: env("SESSION_SECRET"),
    cookieName,
    secureCookie: cookieName.startsWith("__Secure-"),
  });

  const url = new URL(`${env("OIDC_ISSUER").replace(/\/$/, "")}/protocol/openid-connect/logout`);
  url.searchParams.set("post_logout_redirect_uri", returnUrl.toString());
  url.searchParams.set("client_id", env("OIDC_CLIENT_ID"));
  if (token?.idToken) url.searchParams.set("id_token_hint", token.idToken);

  return signedOut(req, url);
}

export async function GET() {
  return NextResponse.json(
    { error: { code: "METHOD_NOT_ALLOWED", message: "Chỉ hỗ trợ POST để đăng xuất." } },
    { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } },
  );
}
