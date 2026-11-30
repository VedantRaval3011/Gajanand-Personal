import { renderDKIcon } from "./DKIcon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS rounds the corners itself, so fill the whole square.
export default function AppleIcon() {
  return renderDKIcon(180, 0);
}
