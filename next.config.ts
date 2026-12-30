import { randomBytes } from "node:crypto";
import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: { optimizePackageImports: ["@mantine/core", "@mantine/hooks"] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin();

export default function config(phase: string): NextConfig {
  // `next dev` only: a throwaway session key, and mock sign-in unless Keycloak is configured.
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    process.env.SESSION_SECRET ||= randomBytes(32).toString("base64");
    process.env.PPM_API_MOCK ||= process.env.OIDC_CLIENT_SECRET ? "0" : "1";
  }
  return withNextIntl(nextConfig);
}
