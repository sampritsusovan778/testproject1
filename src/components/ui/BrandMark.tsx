interface BrandMarkProps {
  size?: number;
  variant?: "dark" | "light";
}

/**
 * Midnight Academia crest: concentric astrolabe / radar rings with muted gold beacon.
 */
export function BrandMark({ size = 38, variant = "dark" }: BrandMarkProps) {
  const bg = variant === "dark" ? "#164e3b" : "#151b18";
  const ring = variant === "dark" ? "#dceae3" : "#2fa877";
  const gold = variant === "dark" ? "#c9a44c" : "#c9a44c";
  const wave = variant === "dark" ? "#eceae3" : "#eceae3";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="40" height="40" rx="6" fill={bg} />
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="5"
        stroke={gold}
        strokeOpacity="0.55"
        strokeWidth="1"
      />
      <circle cx="20" cy="18" r="10" stroke={ring} strokeOpacity="0.45" strokeWidth="1.2" />
      <circle cx="20" cy="18" r="5.5" stroke={ring} strokeWidth="1.3" />
      <path d="M20 8V28" stroke={ring} strokeOpacity="0.5" strokeWidth="1" />
      <path d="M10 18H30" stroke={ring} strokeOpacity="0.5" strokeWidth="1" />
      <circle cx="20" cy="18" r="2.2" fill={gold} />
      <path
        d="M9 29.5C12.5 27.5 16.5 31.5 20 29.5C23.5 27.5 27.5 31.5 31 29.5"
        stroke={wave}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M12.5 33.5H27.5" stroke={gold} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
