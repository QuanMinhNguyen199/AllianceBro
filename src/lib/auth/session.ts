// Writes the session cookie the way next-auth 4.24.15 does (core/lib/cookie.js, jwt/index.js): re-check on any upgrade.
import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import { encode, getToken, type JWT } from "next-auth/jwt";
import { env } from "@/lib/env";
import { needsRefresh, refreshAccessToken, RefreshUnavailableError, SESSION_MAX_AGE_SECONDS } from "./options";

const CHUNK_SIZE = 4096 - 163;

export interface SessionCookie {
  name: string;
  value: string;
  options: { httpOnly: true; sameSite: "lax"; path: "/"; secure: boolean; maxAge: number };
}

export interface FreshToken {
  token: JWT | null;
  cookies: SessionCookie[];
  unavailable: boolean;
}

function isSecureCookie(): boolean {
  return env("NEXTAUTH_URL").startsWith("https://");
}

export function sessionCookieName(): string {
  return `${isSecureCookie() ? "__Secure-" : ""}next-auth.session-token`;
}

function sessionCookies(req: NextRequest, value: string): SessionCookie[] {
  const name = sessionCookieName();
  const options = { httpOnly: true, sameSite: "lax", path: "/", secure: isSecureCookie() } as const;
  const count = Math.ceil(value.length / CHUNK_SIZE);
  const fresh = Array.from({ length: count }, (_, i) => ({
    name: count === 1 ? name : `${name}.${i}`,
    value: value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
    options: { ...options, maxAge: SESSION_MAX_AGE_SECONDS },
  }));

  // getToken joins every cookie sharing the name prefix, so leftovers must be expired.
  const freshNames = new Set(fresh.map((c) => c.name));
  const stale = req.cookies
    .getAll()
    .filter((c) => (c.name === name || c.name.startsWith(`${name}.`)) && !freshNames.has(c.name))
    .map((c) => ({ name: c.name, value: "", options: { ...options, maxAge: 0 } }));

  return [...fresh, ...stale];
}

export async function getFreshToken(req: NextRequest): Promise<FreshToken> {
  const secret = env("SESSION_SECRET");
  const token = await getToken({ req, secret, cookieName: sessionCookieName(), secureCookie: isSecureCookie() });
  if (!token || token.error || !needsRefresh(token)) return { token, cookies: [], unavailable: false };

  let refreshed: JWT;
  try {
    refreshed = await refreshAccessToken(token);
  } catch (err) {
    if (err instanceof RefreshUnavailableError) return { token, cookies: [], unavailable: true };
    throw err;
  }
  const value = await encode({ token: refreshed, secret, maxAge: SESSION_MAX_AGE_SECONDS });
  return { token: refreshed, cookies: sessionCookies(req, value), unavailable: false };
}

export function applySessionCookies<T extends NextResponse>(res: T, cookies: SessionCookie[]): T {
  for (const c of cookies) res.cookies.set(c.name, c.value, c.options);
  return res;
}
