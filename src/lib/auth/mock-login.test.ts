import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorizeMockUser } from "./mock-login";
import { getAuthOptions, needsRefresh } from "./options";

const valid = { username: "an.nguyen", password: "dev" };

beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", "session-secret");
  vi.stubEnv("OIDC_CLIENT_SECRET", "client-secret");
  vi.stubEnv("PPM_API_MOCK", "1");
});

describe("mock login", () => {
  it("accepts a test account, ignoring case and spaces in the username", () => {
    expect(authorizeMockUser(valid)?.name).toBe("Nguyễn Văn An");
    expect(authorizeMockUser({ ...valid, username: " An.Nguyen " })?.name).toBe("Nguyễn Văn An");
  });

  it.each([
    undefined,
    {},
    { username: "an.nguyen" },
    { ...valid, password: "wrong" },
    { ...valid, username: "nobody" },
    { ...valid, username: "constructor" },
  ])("rejects %o", (credentials) => {
    expect(authorizeMockUser(credentials)).toBeNull();
  });

  it.each(["", "0", "true"])("is off when PPM_API_MOCK is %o", (value) => {
    vi.stubEnv("PPM_API_MOCK", value);
    expect(authorizeMockUser(valid)).toBeNull();
    expect(getAuthOptions().providers.map((p) => p.id)).toEqual(["keycloak"]);
  });

  it("replaces Keycloak and needs no OIDC secret", () => {
    vi.stubEnv("OIDC_CLIENT_SECRET", "");
    const { providers } = getAuthOptions();
    expect(providers).toHaveLength(1);
    expect(providers[0].type).toBe("credentials");
  });

  it("issues a session that never asks Keycloak for a refresh", async () => {
    const token = await getAuthOptions().callbacks!.jwt!({
      token: { sub: "mock-an.nguyen" },
      account: { provider: "mock", type: "credentials", providerAccountId: "mock-an.nguyen" },
    } as never);
    expect(token.accessToken).toBeTruthy();
    expect(token.refreshToken).toBeUndefined();
    expect(needsRefresh(token)).toBe(false);
  });
});
