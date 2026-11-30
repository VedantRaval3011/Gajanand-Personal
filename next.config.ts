import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Served at <main-domain>/personal through a rewrite in the main app.
  basePath: "/personal",
  eslint: { ignoreDuringBuilds: true },
  async redirects() {
    // The bare project URL has no page of its own; send it to the app.
    return [{ source: "/", destination: "/personal", basePath: false, permanent: false }];
  },
};

export default nextConfig;
