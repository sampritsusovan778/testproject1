interface CourseThumbnailProps {
  competencyCode: string;
  domain?: string;
  heightClass?: string;
  compact?: boolean;
}

interface PlateTheme {
  bg: string;
  line: string;
  tag: string;
  numeral: string;
}

function getPlateTheme(code: string): PlateTheme {
  const upper = code.toUpperCase();
  if (upper.includes("DWR") || upper.includes("RADAR")) {
    return {
      bg: "#162620",
      line: "#4f8f73",
      tag: "DOPPLER RADAR",
      numeral: "I",
    };
  }
  if (upper.includes("CYC") || upper.includes("MARINE")) {
    return {
      bg: "#1b2421",
      line: "#698f80",
      tag: "CYCLONE WARNING",
      numeral: "II",
    };
  }
  if (upper.includes("NWP") || upper.includes("MODEL")) {
    return {
      bg: "#1d2224",
      line: "#788d8f",
      tag: "NWP & ENSEMBLE",
      numeral: "III",
    };
  }
  if (upper.includes("AGR")) {
    return {
      bg: "#1f261c",
      line: "#7c9466",
      tag: "AGROMETEOROLOGY",
      numeral: "IV",
    };
  }
  if (upper.includes("AVN")) {
    return {
      bg: "#23211e",
      line: "#a88f5a",
      tag: "AVIATION MET",
      numeral: "V",
    };
  }
  return {
    bg: "#17211d",
    line: "#55826f",
    tag: "IMD CURRICULUM",
    numeral: "§",
  };
}

/**
 * Matte editorial academic cover plate (flat forest/charcoal tone + engraved linework + muted gold numeral).
 */
export function CourseThumbnail({
  competencyCode,
  domain,
  heightClass = "h-34",
  compact = false,
}: CourseThumbnailProps) {
  const plate = getPlateTheme(competencyCode);

  return (
    <div
      className={`relative w-full ${heightClass} overflow-hidden flex flex-col justify-between p-4 text-[#eceae3] select-none border-b border-edge`}
      style={{ backgroundColor: plate.bg }}
      aria-hidden="true"
    >
      {/* Fine engraved meteorological contour lines */}
      <svg
        viewBox="0 0 280 140"
        className="absolute inset-0 w-full h-full opacity-35 pointer-events-none"
        preserveAspectRatio="xMaxYMid slice"
      >
        <circle cx="235" cy="64" r="28" stroke={plate.line} strokeWidth="0.9" fill="none" />
        <circle cx="235" cy="64" r="52" stroke={plate.line} strokeWidth="0.7" fill="none" />
        <circle
          cx="235"
          cy="64"
          r="78"
          stroke={plate.line}
          strokeWidth="0.6"
          strokeDasharray="3 5"
          fill="none"
        />
        <line x1="16" y1="108" x2="264" y2="108" stroke={plate.line} strokeOpacity="0.4" strokeWidth="0.6" />
      </svg>

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-black/30 border border-white/15 text-[11px] font-semibold uppercase tracking-wider text-[#eceae3]">
          {competencyCode}
        </span>
        <span className="font-editorial text-sm font-semibold text-[#c9a44c]">
          {plate.numeral}
        </span>
      </div>

      {!compact && (
        <div className="relative z-10">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#c9a44c]">
            {plate.tag}
          </p>
          {domain && (
            <p className="text-xs text-[#eceae3]/80 truncate mt-0.5">{domain}</p>
          )}
        </div>
      )}
    </div>
  );
}
