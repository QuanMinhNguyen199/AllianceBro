import "server-only";
import type { NextAuthOptions } from "next-auth";
import type { JWT } from "next-auth/jwt";
import type { OAuthConfig } from "next-auth/providers/index";
import { env, optionalEnv } from "@/lib/env";
import { isMockLogin, MOCK_PROVIDER_ID, mockLoginProvider } from "./mock-login";

export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
export const REFRESH_MARGIN_SECONDS = 60;
const REFRESH_TIMEOUT_MS = 10_000;

export class RefreshUnavailableError extends Error {
  constructor(reason: string) {
    super(`Token refresh unavailable: ${reason}`);
    this.name = "RefreshUnavailableError";
  }
}

export function needsRefresh(token: JWT, nowSeconds = Math.floor(Date.now() / 1000)): boolean {
  return !token.expiresAt || nowSeconds >= token.expiresAt - REFRESH_MARGIN_SECONDS;
}

function resolveServerSideIssuer(external: string, internal?: string): string {
  if (!internal) return external;
  const cleanInternal = internal.replace(/\/$/, "");
  if (cleanInternal.includes("/realms/")) return cleanInternal;
  const realmMatch = external.match(/\/realms\/[^/]+$/);
  return realmMatch ? `${cleanInternal}${realmMatch[0]}` : cleanInternal;
}

function failedToken(token: JWT): JWT {
  return {
    ...token,
    accessToken: undefined,
    refreshToken: undefined,
    expiresAt: 0,
    error: "RefreshAccessTokenError",
  };
}

async function requestRefresh(token: JWT): Promise<JWT> {
  const external = env("OIDC_ISSUER").replace(/\/$/, "");
  const issuer = resolveServerSideIssuer(external, optionalEnv("OIDC_INTERNAL_ISSUER"));
  const body = new URLSearchParams({
    client_id: env("OIDC_CLIENT_ID"),
    client_secret: env("OIDC_CLIENT_SECRET"),
    grant_type: "refresh_token",
    refresh_token: token.refreshToken!,
  });

  let response: Response;
  try {
    response = await fetch(`${issuer}/protocol/openid-connect/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      // A hung request would otherwise stay in the dedupe map forever.
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    });
  } catch {
    console.error("[OIDC] Refresh unavailable: network error");
    throw new RefreshUnavailableError("network error");
  }

  if (response.status === 400 || response.status === 401) {
    console.error("[OIDC] Refresh token rejected:", response.status);
    return failedToken(token);
  }

  const refreshed = response.ok ? await response.json().catch(() => undefined) : undefined;
  if (!refreshed?.access_token || typeof refreshed.expires_in !== "number") {
    console.error("[OIDC] Refresh unavailable:", response.status);
    throw new RefreshUnavailableError(`status ${response.status}`);
  }

  return {
    ...token,
    accessToken: refreshed.access_token,
    refreshToken: refreshed.refresh_token ?? token.refreshToken,
    idToken: refreshed.id_token ?? token.idToken,
    expiresAt: Math.floor(Date.now() / 1000) + refreshed.expires_in,
    error: undefined,
  };
}

// shortcut: per-process dedupe, needs a shared lock if Keycloak refresh token rotation is on with several pods.
const inFlightRefreshes = new Map<string, Promise<JWT>>();

export function refreshAccessToken(token: JWT): Promise<JWT> {
  const key = token.refreshToken;
  // Must not enter the dedupe map: one user's result would be handed to another.
  if (!key) return Promise.resolve(failedToken(token));
  let pending = inFlightRefreshes.get(key);
  if (!pending) {
    pending = requestRefresh(token).finally(() => inFlightRefreshes.delete(key));
    inFlightRefreshes.set(key, pending);
  }
  return pending;
}

function keycloakOidcProvider(): OAuthConfig<Record<string, unknown>> {
  const external = env("OIDC_ISSUER").replace(/\/$/, "");
  const serverSide = resolveServerSideIssuer(external, optionalEnv("OIDC_INTERNAL_ISSUER"));

  return {
    id: "keycloak",
    name: "Keycloak SSO",
    type: "oauth",
    issuer: external,
    jwks_endpoint: `${serverSide}/protocol/openid-connect/certs`,
    authorization: {
      url: `${external}/protocol/openid-connect/auth`,
      params: { scope: "openid email profile" },
    },
    token: `${serverSide}/protocol/openid-connect/token`,
    userinfo: `${serverSide}/protocol/openid-connect/userinfo`,
    checks: ["pkce", "state"],
    idToken: true,
    profile(p) {
      const preferredUsername = typeof p.preferred_username === "string" ? p.preferred_username : "";
      const name = typeof p.name === "string" ? p.name : "";
      const email = typeof p.email === "string" ? p.email : null;
      return {
        id: String(p.sub ?? ""),
        name: name || preferredUsername || email || "",
        email,
        image: typeof p.picture === "string" ? p.picture : null,
      };
    },
    clientId: env("OIDC_CLIENT_ID"),
    clientSecret: env("OIDC_CLIENT_SECRET"),
  };
}

export function getAuthOptions(): NextAuthOptions {
  return {
    secret: env("SESSION_SECRET"),
    providers: [isMockLogin() ? mockLoginProvider() : keycloakOidcProvider()],
    session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
    pages: { signIn: "/login" },
    callbacks: {
      async jwt({ token, account }) {
        if (account?.provider === MOCK_PROVIDER_ID) {
          // No refresh token: the session simply ends after its max age.
          return {
            ...token,
            accessToken: "mock",
            expiresAt: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
          };
        }

        if (account) {
          // name and email are already on the token, set by next-auth from profile()
          return {
            ...token,
            accessToken: account.access_token,
            refreshToken: account.refresh_token,
            idToken: account.id_token,
            expiresAt: account.expires_at,
          };
        }

        if (token.error || !token.refreshToken || !needsRefresh(token)) return token;

        try {
          return await refreshAccessToken(token);
        } catch (err) {
          if (err instanceof RefreshUnavailableError) return token;
          throw err;
        }
      },
      // Whatever is returned here is readable by browser JS: never add token fields.
      async session({ session, token }) {
        return {
          expires: session.expires,
          user: { name: token.name, email: token.email },
          error: token.error,
        };
      },
    },
  };
}
