import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Personal Day Book",
    short_name: "DK Book",
    start_url: "/personal",
    scope: "/personal",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ea580c",
    icons: [{ src: "/personal/icon", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
