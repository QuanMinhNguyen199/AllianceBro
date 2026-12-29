import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { env, MissingEnvError, optionalEnv } from "./env";

describe("env", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PHASE", undefined);
    vi.stubEnv("SESSION_SECRET", undefined);
    vi.stubEnv("OIDC_CLIENT_ID", undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("throws MissingEnvError naming the variable when SESSION_SECRET is missing", () => {
    expect(() => env("SESSION_SECRET")).toThrow(MissingEnvError);
    expect(() => env("SESSION_SECRET")).toThrow(/SESSION_SECRET/);
    expect(optionalEnv("SESSION_SECRET")).toBeUndefined();
  });

  it("uses devDefault outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(env("OIDC_CLIENT_ID")).toBe("ppm-web");
  });

  it("ignores devDefault in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => env("OIDC_CLIENT_ID")).toThrow(MissingEnvError);
  });

  it("returns placeholder during next build", () => {
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    expect(env("SESSION_SECRET")).toBe("__missing_SESSION_SECRET__");
  });
});
