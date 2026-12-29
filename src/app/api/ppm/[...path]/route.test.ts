import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getFreshToken, type FreshToken } from "@/lib/auth/session";
import { GET, POST } from "./route";

vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  getFreshToken: vi.fn(),
}));

const TOKEN = { sub: "user-1", name: "An", email: "an@example.com", accessToken: "access" };
const signedIn = (over: Partial<FreshToken> = {}) =>
  vi.mocked(getFreshToken).mockResolvedValue({ token: TOKEN, cookies: [], unavailable: false, ...over });

let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;

beforeEach(() => {
  vi.mocked(getFreshToken).mockReset();
  vi.stubEnv("NEXTAUTH_URL", "http://localhost:3000");
  vi.stubEnv("PPM_API_URL", "http://api/api/v1");
  vi.stubEnv("PPM_API_MOCK", "");
  fetchMock = vi.fn<typeof fetch>(async () => Response.json({ ok: true }));
  vi.stubGlobal("fetch", fetchMock);
  signedIn();
});

function call(path: string[], init?: { method: "POST"; headers: Record<string, string> }) {
  const req = new NextRequest(`http://localhost:3000/api/ppm/${path.join("/")}`, init);
  const handler = init ? POST : GET;
  return handler(req, { params: Promise.resolve({ path }) });
}

async function expectError(res: Response, status: number, code: string) {
  expect(res.status).toBe(status);
  expect((await res.json()).error.code).toBe(code);
  expect(fetchMock).not.toHaveBeenCalled();
}

describe("BFF route", () => {
  it("returns 401 SESSION_EXPIRED without calling the API when there is no token", async () => {
    signedIn({ token: null });
    await expectError(await call(["me"]), 401, "SESSION_EXPIRED");
  });

  it("returns 401 and keeps the session cookies when the refresh failed", async () => {
    signedIn({
      token: { ...TOKEN, error: "RefreshAccessTokenError" },
      cookies: [{ name: "s", value: "v", options: { httpOnly: true, sameSite: "lax", path: "/", secure: false, maxAge: 60 } }],
    });
    const res = await call(["me"]);
    expect(res.cookies.get("s")?.value).toBe("v");
    await expectError(res, 401, "SESSION_EXPIRED");
  });

  it("returns 403 FORBIDDEN_ORIGIN for POST from another origin", async () => {
    const res = await call(["demands"], { method: "POST", headers: { origin: "http://evil" } });
    await expectError(res, 403, "FORBIDDEN_ORIGIN");
    expect(getFreshToken).not.toHaveBeenCalled();
  });

  it("returns 503 AUTH_UNAVAILABLE when Keycloak is down", async () => {
    signedIn({ unavailable: true });
    await expectError(await call(["me"]), 503, "AUTH_UNAVAILABLE");
  });

  it("serves the /me fixture when mocked, only after the token check", async () => {
    vi.stubEnv("PPM_API_MOCK", "1");
    signedIn({ token: null });
    await expectError(await call(["me"]), 401, "SESSION_EXPIRED");
    signedIn();
    const res = await call(["me"]);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user).toEqual({ id: TOKEN.sub, name: TOKEN.name, email: TOKEN.email });
    expect(body.permissions).toContain("ppm.access");
    expect(body.roleAssignments).toHaveLength(3);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("serves the /me fixture in a production build when mocked", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PPM_API_MOCK", "1");
    expect((await call(["me"])).status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 501 NOT_MOCKED for other paths when mocked", async () => {
    vi.stubEnv("PPM_API_MOCK", "1");
    await expectError(await call(["demands"]), 501, "NOT_MOCKED");
  });

  it("returns 400 BAD_PATH for traversal", async () => {
    await expectError(await call([".."]), 400, "BAD_PATH");
  });

  it("sets refreshed session cookies on the forwarded response", async () => {
    signedIn({
      cookies: [{ name: "s", value: "new", options: { httpOnly: true, sameSite: "lax", path: "/", secure: false, maxAge: 60 } }],
    });
    const res = await call(["demands"]);
    expect(res.status).toBe(200);
    expect(res.cookies.get("s")?.value).toBe("new");
    expect(String(fetchMock.mock.calls[0][0])).toBe("http://api/api/v1/demands");
  });
});
