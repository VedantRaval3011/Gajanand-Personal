import { ImageResponse } from "next/og";

/** The DK icon: white "DK" on an orange rounded square. Shared by the tab, home-screen and web-app icons. */
export function renderDKIcon(size: number, radiusRatio = 0.22) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ea580c",
          borderRadius: size * radiusRatio,
          color: "#ffffff",
          fontSize: size * 0.5,
          fontWeight: 800,
          letterSpacing: size * 0.02,
        }}
      >
        DK
      </div>
    ),
    { width: size, height: size }
  );
}
