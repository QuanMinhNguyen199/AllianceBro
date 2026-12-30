import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH,
  trailingSlash: true,
  reactStrictMode: true,
  typescript: { ignoreBuildErrors: process.env.PAGES_SKIP_TYPES === "1" },
  experimental: { optimizePackageImports: ["@mantine/core", "@mantine/hooks"] },
};

export default createNextIntlPlugin()(nextConfig);
