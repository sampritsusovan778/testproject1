type BadgeTone =
  | "APPROVED"
  | "PENDING"
  | "REJECTED"
  | "REVOKED"
  | "EXPIRED"
  | "EXPIRING_SOON"
  | "TAMPERED"
  | "VALID"
  | "CLEAN"
  | "FLAGGED"
  | "AUTO_SUBMITTED"
  | "PUBLISHED"
  | "DRAFT"
  | "STRONG"
  | "ON_TRACK"
  | "NEEDS_FOCUS"
  | "UNASSESSED"
  | "BASELINE"
  | "PROCTORED"
  | "PASSED"
  | "GOLD"
  | "INFO"
  | "NEUTRAL";

interface StatusBadgeProps {
  status: string;
  label?: string;
  className?: string;
  dot?: boolean;
}

const STYLE_MAP: Record<BadgeTone, string> = {
  APPROVED: "bg-status-ok-bg text-status-ok-fg border-status-ok-border",
  VALID: "bg-status-ok-bg text-status-ok-fg border-status-ok-border",
  CLEAN: "bg-status-ok-bg text-status-ok-fg border-status-ok-border",
  PUBLISHED: "bg-status-ok-bg text-status-ok-fg border-status-ok-border",
  STRONG: "bg-status-ok-bg text-status-ok-fg border-status-ok-border",
  PASSED: "bg-status-ok-bg text-status-ok-fg border-status-ok-border",

  GOLD: "bg-gold-soft text-gold border-gold-border",
  PENDING: "bg-status-warn-bg text-status-warn-fg border-status-warn-border",
  FLAGGED: "bg-status-warn-bg text-status-warn-fg border-status-warn-border",
  NEEDS_FOCUS: "bg-status-warn-bg text-status-warn-fg border-status-warn-border",
  BASELINE: "bg-gold-soft text-gold border-gold-border",
  REVOKED: "bg-status-warn-bg text-status-warn-fg border-status-warn-border",
  EXPIRING_SOON: "bg-status-warn-bg text-status-warn-fg border-status-warn-border",

  EXPIRED: "bg-status-err-bg text-status-err-fg border-status-err-border",
  TAMPERED: "bg-status-err-bg text-status-err-fg border-status-err-border",
  REJECTED: "bg-status-err-bg text-status-err-fg border-status-err-border",
  AUTO_SUBMITTED: "bg-status-err-bg text-status-err-fg border-status-err-border",

  ON_TRACK: "bg-accent-soft text-accent border-status-ok-border",
  PROCTORED: "bg-status-info-bg text-status-info-fg border-status-info-border",
  INFO: "bg-status-info-bg text-status-info-fg border-status-info-border",

  DRAFT: "bg-elevated text-ink-secondary border-edge",
  UNASSESSED: "bg-elevated text-ink-muted border-edge",
  NEUTRAL: "bg-elevated text-ink-secondary border-edge",
};

export function StatusBadge({ status, label, className = "", dot = true }: StatusBadgeProps) {
  const key = status.toUpperCase() as BadgeTone;
  const styles = STYLE_MAP[key] ?? STYLE_MAP.NEUTRAL;
  const text = label ?? status.replaceAll("_", " ");

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm border text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap ${styles} ${className}`}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />}
      <span>{text}</span>
    </span>
  );
}
