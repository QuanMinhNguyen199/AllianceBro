import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { encode, type JWT } from "next-auth/jwt";
import { proxy } from "./proxy";

const SECRET = "test-secret";

beforeEach(() => vi.stubEnv("SESSION_SECRET", SECRET));

async function request(path: string, token?: JWT) {
  const headers: Record<string, string> = {};
  if (token) headers.cookie = `next-auth.session-token=${await encode({ token, secret: SECRET })}`;
  return new NextRequest(`http://localhost:3000${path}`, { headers });
}

const passed = (res: Response) => res.headers.get("x-middleware-next") === "1";
const past = () => Math.floor(Date.now() / 1000) - 10;

describe("proxy", () => {
  it("lets /login through without a session", async () => {
    expect(passed(await proxy(await request("/login")))).toBe(true);
  });

  it("redirects pages to /login with callbackUrl", async () => {
    const res = await proxy(await request("/reports?x=1"));
    const location = new URL(res.headers.get("location")!);
    expect(location.pathname + location.search).toBe("/login?callbackUrl=%2Freports%3Fx%3D1");
  });

  it("returns 401 JSON SESSION_EXPIRED for /api/ppm without session", async () => {
    const res = await proxy(await request("/api/ppm/me"));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      error: { code: "SESSION_EXPIRED", message: "Phiên đăng nhập đã hết hạn." },
    });
  });

  it("lets an expired token with refresh token through", async () => {
    const res = await proxy(await request("/reports", { expiresAt: past(), refreshToken: "r" }));
    expect(passed(res)).toBe(true);
  });

  it("redirects an expired token without refresh token", async () => {
    const res = await proxy(await request("/reports", { expiresAt: past() }));
    expect(res.status).toBe(307);
  });

  it("redirects when token has RefreshAccessTokenError", async () => {
    const res = await proxy(await request("/reports", { error: "RefreshAccessTokenError", refreshToken: "r" }));
    expect(res.status).toBe(307);
  });

  it("reads the __Secure- cookie when NEXTAUTH_URL is https", async () => {
    vi.stubEnv("NEXTAUTH_URL", "https://ppm.example");
    const value = await encode({ token: { refreshToken: "r" }, secret: SECRET });
    const req = new NextRequest("https://ppm.example/reports", {
      headers: { cookie: `__Secure-next-auth.session-token=${value}` },
    });
    expect(passed(await proxy(req))).toBe(true);
  });
});
