import { BASE_PATH } from "@/components/daybook/api";

/** Plain <img>: files in public/ are served under the app's base path. */
export function GajanandLogo({ dark = false, size = 48, className = "", onClick }: { dark?: boolean; size?: number; className?: string; onClick?: () => void }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${BASE_PATH}/${dark ? "GFLogo.png" : "lightlogo.png"}`}
      alt="Gajanand logo"
      width={size}
      height={size}
      className={className}
      onClick={onClick}
    />
  );
}

/** Simple "DK" letters in a rounded badge. */
export function DKLogo({ size = 48 }: { size?: number }) {
  return (
    <div
      role="img"
      aria-label="DK logo"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className="flex items-center justify-center rounded-xl bg-orange-600 text-white font-bold tracking-wide select-none shadow-sm"
    >
      DK
    </div>
  );
}
