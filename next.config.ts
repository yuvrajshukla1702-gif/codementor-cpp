import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This repo has its own lockfile. Pin the root so Next does not walk up to another one.
  turbopack: { root: path.resolve(process.cwd()) },
  // The optional loopback launcher serves the existing Next project in place.
  output: process.env.GAMING_LAB_LOCAL === "1" ? undefined : "standalone",
  serverExternalPackages: ["@prisma/client", "prisma", "@cursor/sdk", "ws"],
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
};

export default nextConfig;
