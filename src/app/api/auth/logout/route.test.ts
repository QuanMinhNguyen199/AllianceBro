import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { encode } from "next-auth/jwt";
import { GET, POST, sanitizeRedirectPath } from "./route";

const SECRET = "test-secret";

beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", SECRET);
  vi.stubEnv("PPM_API_MOCK", "");
});

function post(headers: Record<string, string>, body?: URLSearchParams) {
  return new NextRequest("http://localhost:3000/api/auth/logout", { method: "POST", headers, body });
}

describe("logout", () => {
  it("GET returns 405", async () => {
    const res = await GET();
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("POST");
  });

  it("POST from another origin returns 403", async () => {
    const res = await POST(post({ origin: "https://evil.example" }));
    expect(res.status).toBe(403);
    expect((await res.json()).error.code).toBe("FORBIDDEN_ORIGIN");
    expect(res.headers.getSetCookie()).toEqual([]);
  });

  it("POST redirects to the Keycloak end-session url with id_token_hint and clears cookies", async () => {
    const value = await encode({ token: { idToken: "id-token" }, secret: SECRET });
    const res = await POST(
      post({
        origin: "http://localhost:3000",
        cookie: `next-auth.session-token=${value}`,
      }),
    );
    expect(res.status).toBe(303);
    const url = new URL(res.headers.get("location")!);
    expect(url.origin + url.pathname).toBe("http://localhost:8080/realms/ppm-dev/protocol/openid-connect/logout");
    expect(url.searchParams.get("id_token_hint")).toBe("id-token");
    expect(url.searchParams.get("post_logout_redirect_uri")).toBe("http://localhost:3000/login");
    expect(res.headers.getSetCookie()).toEqual([
      expect.stringMatching(/^next-auth\.session-token=;.*Path=\/;.*Max-Age=0/),
    ]);
  });

  it("clears every chunk of a __Secure- session cookie and for an https app", async () => {
    vi.stubEnv("NEXTAUTH_URL", "https://ppm.example");
    const value = await encode({ token: { idToken: "id-token" }, secret: SECRET });
    const name = "__Secure-next-auth.session-token";
    const res = await POST(
      post({
        origin: "https://ppm.example",
        cookie: `${name}.0=${value.slice(0, 50)}; ${name}.1=${value.slice(50)}; other=1`,
      }),
    );
    expect(res.status).toBe(303);
    expect(new URL(res.headers.get("location")!).searchParams.get("id_token_hint")).toBe("id-token");
    const cookies = res.headers.getSetCookie();
    for (const n of [name, `${name}.0`, `${name}.1`]) {
      const cookie = cookies.find((c) => c.startsWith(`${n}=;`));
      expect(cookie).toContain("Max-Age=0");
      expect(cookie).toContain("Secure");
    }
    expect(cookies.some((c) => c.startsWith("other="))).toBe(false);
  });

  it("does not expose the id token in a readable body", async () => {
    const value = await encode({ token: { idToken: "id-token" }, secret: SECRET });
    const res = await POST(
      post({
        origin: "http://localhost:3000",
        accept: "application/json",
        "content-type": "application/json",
        cookie: `next-auth.session-token=${value}`,
      }),
    );
    expect(res.status).toBe(303);
    expect(await res.text()).not.toContain("id-token");
  });

  it("takes next from the form body", async () => {
    const res = await POST(post({ origin: "http://localhost:3000" }, new URLSearchParams({ next: "/reports?a=1" })));
    const url = new URL(res.headers.get("location")!);
    expect(url.searchParams.get("post_logout_redirect_uri")).toBe("http://localhost:3000/reports?a=1");
  });

  it("returns straight to the app and clears cookies in mock mode", async () => {
    vi.stubEnv("PPM_API_MOCK", "1");
    const res = await POST(post({ origin: "http://localhost:3000", cookie: "next-auth.session-token=x" }));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("http://localhost:3000/login");
    expect(res.headers.getSetCookie()).toEqual([
      expect.stringMatching(/^next-auth\.session-token=;.*Path=\/;.*Max-Age=0/),
    ]);
  });

  it("sanitizeRedirectPath only keeps local paths", () => {
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "/\t/evil.com", "/..//evil.com"]) {
      expect(sanitizeRedirectPath(bad)).toBe("/login");
    }
    expect(sanitizeRedirectPath("/reports?a=1")).toBe("/reports?a=1");
  });
});
