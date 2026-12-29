import { NextRequest, NextResponse } from "next/server";
import { decode, encode, getToken, type JWT } from "next-auth/jwt";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applySessionCookies, getFreshToken, sessionCookieName } from "./session";

const SECRET = "session-secret";
const NAME = "next-auth.session-token";
const fetchMock = vi.fn();
const now = () => Math.floor(Date.now() / 1000);
const reply = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });
const session = (expiresAt = 0): JWT => ({ accessToken: "a1", refreshToken: "r1", idToken: "i1", expiresAt });

const request = (cookie: string) => new NextRequest("http://localhost:3000/api/x", { headers: { cookie } });
const signedIn = async (token: JWT, name = NAME, extra = "") =>
  request(`${name}=${await encode({ token, secret: SECRET })}${extra}`);

beforeEach(() => {
  vi.stubEnv("NEXTAUTH_URL", "http://localhost:3000");
  vi.stubEnv("SESSION_SECRET", SECRET);
  vi.stubEnv("OIDC_ISSUER", "http://localhost:8080/realms/ppm-dev");
  vi.stubEnv("OIDC_INTERNAL_ISSUER", "");
  vi.stubEnv("OIDC_CLIENT_ID", "ppm-web");
  vi.stubEnv("OIDC_CLIENT_SECRET", "client-secret");
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  fetchMock.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("getFreshToken", () => {
  it("returns no cookies when the token is still valid", async () => {
    const result = await getFreshToken(await signedIn(session(now() + 3600)));
    expect(result).toMatchObject({ token: { accessToken: "a1" }, cookies: [], unavailable: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns no token without a session cookie", async () => {
    expect(await getFreshToken(request(""))).toEqual({ token: null, cookies: [], unavailable: false });
  });

  it("does not refresh an already failed session", async () => {
    const result = await getFreshToken(await signedIn({ ...session(), error: "RefreshAccessTokenError" }));
    expect(result.cookies).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refreshes an expiring token and returns a cookie getToken can read back", async () => {
    fetchMock.mockResolvedValue(reply(200, { access_token: "a2", expires_in: 300 }));
    const { token, cookies } = await getFreshToken(await signedIn(session(now() + 30)));
    expect(token?.accessToken).toBe("a2");
    expect(cookies.map((c) => c.name)).toEqual([NAME]);
    expect(cookies[0].options).toEqual({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: false,
      maxAge: 30 * 24 * 60 * 60,
    });
    const res = applySessionCookies(NextResponse.json({}), cookies);
    const next = request(`${NAME}=${res.cookies.get(NAME)?.value}`);
    expect((await getToken({ req: next, secret: SECRET }))?.accessToken).toBe("a2");
  });

  it("writes a failed refresh into the cookie", async () => {
    fetchMock.mockResolvedValue(reply(400, { error: "invalid_grant" }));
    const { cookies } = await getFreshToken(await signedIn(session()));
    const stored = await decode({ token: cookies[0].value, secret: SECRET });
    expect(stored?.error).toBe("RefreshAccessTokenError");
    expect(stored?.refreshToken).toBeUndefined();
  });

  it("splits large tokens into chunks and expires stale chunks", async () => {
    // 9000 chars (as planned) would need 4 chunks, so 8000 is used to get exactly 3.
    const idToken = "x".repeat(8000);
    fetchMock.mockResolvedValue(reply(200, { access_token: "a2", expires_in: 300, id_token: idToken }));
    const old = await encode({ token: session(), secret: SECRET });
    const { cookies } = await getFreshToken(request(`${NAME}.0=${old.slice(0, 50)}; ${NAME}.3=${old.slice(50)}`));
    const live = cookies.filter((c) => c.options.maxAge > 0);
    expect(live.map((c) => c.name)).toEqual([`${NAME}.0`, `${NAME}.1`, `${NAME}.2`]);
    expect(live.every((c) => c.value.length > 0 && c.value.length <= 4096 - 163)).toBe(true);
    // The leftover chunk must go, or getToken would join it in.
    const stale = cookies.filter((c) => c.options.maxAge === 0).map((c) => c.name);
    expect(stale).toEqual([`${NAME}.3`]);
    const next = request(live.map((c) => `${c.name}=${c.value}`).join("; "));
    expect((await getToken({ req: next, secret: SECRET }))?.idToken).toBe(idToken);
  });

  it("expires the unchunked cookie when the new one is chunked", async () => {
    fetchMock.mockResolvedValue(reply(200, { access_token: "a2", expires_in: 300, id_token: "x".repeat(8000) }));
    const { cookies } = await getFreshToken(await signedIn(session()));
    expect(cookies.filter((c) => c.options.maxAge === 0).map((c) => c.name)).toEqual([NAME]);
  });

  it("uses __Secure- name when NEXTAUTH_URL is https", async () => {
    vi.stubEnv("NEXTAUTH_URL", "https://ppm.example.com");
    fetchMock.mockResolvedValue(reply(200, { access_token: "a2", expires_in: 300 }));
    expect(sessionCookieName()).toBe(`__Secure-${NAME}`);
    const { cookies } = await getFreshToken(await signedIn(session(), `__Secure-${NAME}`));
    expect(cookies.map((c) => [c.name, c.options.secure])).toEqual([[`__Secure-${NAME}`, true]]);
  });

  it("marks unavailable and keeps session when Keycloak is down", async () => {
    fetchMock.mockResolvedValue(reply(503));
    const result = await getFreshToken(await signedIn(session()));
    expect(result.unavailable).toBe(true);
    expect(result.cookies.length).toBe(0);
    expect(result.token?.accessToken).toBe("a1");
  });
});
