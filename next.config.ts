import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Served at <main-domain>/personal-day-book through a rewrite in the main app.
  basePath: "/personal-day-book",
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
