import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Served at <main-domain>/personal-day-book through a rewrite in the main app.
  basePath: "/personal-day-book",
  eslint: { ignoreDuringBuilds: true },
  async redirects() {
    // The bare project URL has no page of its own; send it to the app.
    return [{ source: "/", destination: "/personal-day-book", basePath: false, permanent: false }];
  },
};

export default nextConfig;
