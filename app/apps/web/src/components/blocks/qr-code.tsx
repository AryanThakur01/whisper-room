import { useMemo } from "react";
import qrcode from "qrcode-generator";
import { cn } from "@/utils/cn";

// Scanners need four empty modules around the code (ISO/IEC 18004).
const QUIET_ZONE = 4;
// Automatic size, error correction M: survives about 15% damage, plenty for a screen.
const TYPE_NUMBER = 0;
const ERROR_CORRECTION = "M";

/** One SVG path drawing every dark module as a 1x1 square, offset by the quiet zone. */
function modulePath(value: string): { path: string; size: number } {
  const code = qrcode(TYPE_NUMBER, ERROR_CORRECTION);
  code.addData(value);
  code.make();
  const count = code.getModuleCount();
  const squares: string[] = [];
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (code.isDark(row, col)) squares.push(`M${col + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`);
    }
  }
  return { path: squares.join(""), size: count + QUIET_ZONE * 2 };
}

type QrCodeProps = { value: string; label: string; className?: string };

/** A QR code drawn in the browser; always dark on white, which every scanner reads. */
function QrCode({ value, label, className }: QrCodeProps) {
  const { path, size } = useMemo(() => modulePath(value), [value]);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={cn("rounded-card bg-white", className)}
    >
      <path d={path} fill="#000" />
    </svg>
  );
}

export { QrCode };
