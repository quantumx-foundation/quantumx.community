import Image from "next/image";

/** QuantumX mark, traced from the foundation's app icon. Inherits `currentColor`. */
export const MARK_VIEWBOX = "117 203 790 618";
export const MARK_PATHS = [
  "M117 203H311L500 392V203H714V607L521 417H117Z",
  "M311 417L503 607H907V821H714L524 631V821H311Z",
];

export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox={MARK_VIEWBOX} aria-hidden className={className} fill="currentColor">
      {MARK_PATHS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** The mark wearing a Santa cap, for Christmas. Size it by height; swap back to `LogoMark` after the season. */
export function ChristmasLogoMark({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`relative inline-block ${className}`}>
      <LogoMark className="h-full w-auto" />
      {/* Offsets are percentages of the mark, so the cap stays on the right-hand pillar at any size. */}
      <Image
        src="/santa-cap.webp"
        alt=""
        width={240}
        height={147}
        unoptimized
        loading="eager"
        className="absolute left-[24.6%] top-[-36.4%] h-auto w-[57.2%] max-w-none"
      />
    </span>
  );
}
