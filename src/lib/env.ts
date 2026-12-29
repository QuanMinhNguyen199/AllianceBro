import "server-only";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

interface EnvSpec {
  about: string;
  devDefault?: string;
}

// Secrets must never get a devDefault.
const ENV_VARS = {
  NEXTAUTH_URL: { about: "Public URL of this app", devDefault: "http://localhost:3000" },
  SESSION_SECRET: { about: "Session cookie encryption key (openssl rand -base64 32)" },
  OIDC_ISSUER: { about: "Public Keycloak realm issuer", devDefault: "http://localhost:8080/realms/ppm-dev" },
  OIDC_INTERNAL_ISSUER: { about: "In-cluster Keycloak issuer, if different from the public one" },
  OIDC_CLIENT_ID: { about: "OIDC client ID", devDefault: "ppm-web" },
  OIDC_CLIENT_SECRET: { about: "OIDC confidential client secret" },
  PPM_API_URL: { about: "Base URL of ppm-api", devDefault: "http://localhost:4000/api/v1" },
  PPM_API_MOCK: { about: "Mock ppm-api responses" },
} satisfies Record<string, EnvSpec>;

export type EnvName = keyof typeof ENV_VARS;

export class MissingEnvError extends Error {
  constructor(readonly names: EnvName[]) {
    super(`Missing env ${names.map((n) => `${n} (${ENV_VARS[n].about})`).join(", ")}`);
    this.name = "MissingEnvError";
  }
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export function optionalEnv(name: EnvName): string | undefined {
  const value = process.env[name]?.trim();
  if (value) return value;
  const spec: EnvSpec = ENV_VARS[name];
  return isProduction() ? undefined : spec.devDefault;
}

export function env(name: EnvName): string {
  const value = optionalEnv(name);
  if (value) return value;
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return `__missing_${name}__`;
  throw new MissingEnvError([name]);
}
