import type { Session } from "next-auth";
import type { JWT } from "next-auth/jwt";
import { inspect } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAuthOptions, needsRefresh, refreshAccessToken, RefreshUnavailableError } from "./options";

const fetchMock = vi.fn();
const now = () => Math.floor(Date.now() / 1000);
const reply = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });
const expired = (refreshToken = "r1"): JWT => ({ accessToken: "a1", refreshToken, idToken: "i1", expiresAt: 0 });

beforeEach(() => {
  vi.stubEnv("OIDC_ISSUER", "http://localhost:8080/realms/ppm-dev");
  vi.stubEnv("OIDC_INTERNAL_ISSUER", "");
  vi.stubEnv("OIDC_CLIENT_ID", "ppm-web");
  vi.stubEnv("OIDC_CLIENT_SECRET", "client-secret");
  vi.stubEnv("SESSION_SECRET", "session-secret");
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  const logged = inspect(vi.mocked(console.error).mock.calls);
  for (const secret of ["a1", "r1", "i1", "a2", "r2", "client-secret"]) expect(logged).not.toContain(secret);
  fetchMock.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("needsRefresh", () => {
  it("is false when more than 60s remain", () => {
    expect(needsRefresh({ expiresAt: 1061 }, 1000)).toBe(false);
  });
  it("is true within 60s", () => {
    expect(needsRefresh({ expiresAt: 1060 }, 1000)).toBe(true);
  });
  it("is true without expiresAt", () => {
    expect(needsRefresh({}, 1000)).toBe(true);
  });
});

describe("refreshAccessToken", () => {
  it("refreshes and keeps old refresh token when Keycloak omits it", async () => {
    fetchMock.mockResolvedValue(reply(200, { access_token: "a2", expires_in: 300 }));
    const token = await refreshAccessToken(expired());
    expect(token).toMatchObject({ accessToken: "a2", refreshToken: "r1", idToken: "i1" });
    expect(token.error).toBeUndefined();
    expect(token.expiresAt).toBeGreaterThanOrEqual(now() + 299);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:8080/realms/ppm-dev/protocol/openid-connect/token");
    expect(Object.fromEntries(init.body)).toEqual({
      client_id: "ppm-web",
      client_secret: "client-secret",
      grant_type: "refresh_token",
      refresh_token: "r1",
    });
  });

  it("uses the internal issuer when set", async () => {
    vi.stubEnv("OIDC_INTERNAL_ISSUER", "http://keycloak:8080");
    fetchMock.mockResolvedValue(reply(200, { access_token: "a2", expires_in: 300 }));
    await refreshAccessToken(expired());
    expect(fetchMock.mock.calls[0][0]).toBe("http://keycloak:8080/realms/ppm-dev/protocol/openid-connect/token");
  });

  it.each([400, 401])("marks RefreshAccessTokenError on %i", async (status) => {
    fetchMock.mockResolvedValue(reply(status, { error: "invalid_grant" }));
    const token = await refreshAccessToken(expired());
    expect(token).toMatchObject({ error: "RefreshAccessTokenError", expiresAt: 0 });
    expect(token.accessToken).toBeUndefined();
    expect(token.refreshToken).toBeUndefined();
    expect(token.idToken).toBe("i1");
  });

  it("throws RefreshUnavailableError on 503", async () => {
    fetchMock.mockResolvedValue(reply(503));
    await expect(refreshAccessToken(expired())).rejects.toThrow(RefreshUnavailableError);
  });

  it("throws RefreshUnavailableError on network error", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(refreshAccessToken(expired())).rejects.toThrow(RefreshUnavailableError);
    expect(vi.mocked(console.error).mock.calls).toEqual([["[OIDC] Refresh unavailable: network error"]]);
  });

  it("fails without a refresh token and does not call fetch", async () => {
    const [first, second] = await Promise.all(
      ["x", "y"].map((sub) => refreshAccessToken({ ...expired(), sub, refreshToken: undefined })),
    );
    expect(first).toMatchObject({ sub: "x", error: "RefreshAccessTokenError", expiresAt: 0 });
    expect(second.sub).toBe("y");
    expect(first.accessToken).toBeUndefined();
    expect(first.idToken).toBe("i1");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("throws RefreshUnavailableError when expires_in is not a number", async () => {
    fetchMock.mockResolvedValue(reply(200, { access_token: "a2", expires_in: "300" }));
    await expect(refreshAccessToken(expired())).rejects.toThrow(RefreshUnavailableError);
  });

  it("throws RefreshUnavailableError on 200 without an access token", async () => {
    fetchMock.mockResolvedValue(new Response("<html>", { status: 200 }));
    await expect(refreshAccessToken(expired())).rejects.toThrow(RefreshUnavailableError);
  });

  it("dedupes concurrent refreshes with the same refresh token", async () => {
    fetchMock.mockImplementation(async () => reply(200, { access_token: "a2", expires_in: 300 }));
    const tokens = await Promise.all(Array.from({ length: 5 }, () => refreshAccessToken(expired())));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(tokens.map((t) => t.accessToken)).toEqual(Array(5).fill("a2"));
  });

  it("does not share refreshes across different refresh tokens", async () => {
    fetchMock.mockImplementation(async () => reply(200, { access_token: "a2", expires_in: 300 }));
    await Promise.all([refreshAccessToken(expired("r1")), refreshAccessToken(expired("r2"))]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("forgets a settled refresh, including a failed one", async () => {
    fetchMock.mockResolvedValueOnce(reply(503)).mockImplementation(async () => reply(200, { access_token: "a2", expires_in: 300 }));
    await expect(refreshAccessToken(expired())).rejects.toThrow(RefreshUnavailableError);
    await refreshAccessToken(expired());
    await refreshAccessToken(expired());
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe("callbacks", () => {
  const jwt = (params: object) => getAuthOptions().callbacks!.jwt!(params as never);

  it("jwt callback stores the Keycloak tokens at sign-in", async () => {
    const account = { access_token: "a1", refresh_token: "r1", id_token: "i1", expires_at: 123 };
    const token = await jwt({ token: { name: "An", email: "an@example.com" }, account });
    expect(token).toEqual({
      name: "An",
      email: "an@example.com",
      accessToken: "a1",
      refreshToken: "r1",
      idToken: "i1",
      expiresAt: 123,
    });
  });

  it("jwt callback keeps the old token when Keycloak is unavailable", async () => {
    fetchMock.mockResolvedValue(reply(503));
    const token = await jwt({ token: expired(), account: null });
    expect(token.accessToken).toBe("a1");
    expect(token.error).toBeUndefined();
  });

  it("jwt callback does not refresh a fresh or already failed token", async () => {
    await jwt({ token: { ...expired(), expiresAt: now() + 3600 }, account: null });
    await jwt({ token: { ...expired(), error: "RefreshAccessTokenError" }, account: null });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [{ name: "Nguyễn Văn An", preferred_username: "an.nguyen", email: "an@example.com" }, "Nguyễn Văn An"],
    [{ preferred_username: "an.nguyen", email: "an@example.com" }, "an.nguyen"],
    [{ email: "an@example.com" }, "an@example.com"],
  ])("profile picks the display name from %o", async (claims, expected) => {
    const provider = getAuthOptions().providers[0] as unknown as { profile: (p: object) => { name: string } };
    expect(provider.profile({ sub: "1", ...claims }).name).toBe(expected);
  });

  it("session callback exposes no tokens", async () => {
    const session = (await getAuthOptions().callbacks!.session!({
      session: { expires: "2027-01-01T00:00:00.000Z", user: { name: "An" } },
      token: { ...expired(), name: "An", email: "an@example.com", error: "RefreshAccessTokenError" },
    } as never)) as Session;
    expect(["expires", "user", "error"]).toEqual(expect.arrayContaining(Object.keys(session)));
    for (const secret of ["a1", "r1", "i1"]) expect(JSON.stringify(session)).not.toContain(`"${secret}"`);
  });
});
