const STATUS_TONE_MAP = {
  verified: "success",
  approved: "success",
  completed: "success",
  proposal_approved: "success",
  prototype_approved: "success",
  testing_approved: "success",
  healthy: "success",
  low: "success",

  pending: "warning",
  needs_revision: "warning",
  under_review: "warning",
  proposal_submitted: "warning",
  prototype_submitted: "warning",
  testing: "warning",
  final_report_submitted: "warning",
  medium: "warning",
  draft: "neutral",

  rejected: "danger",
  on_hold: "danger",
  high: "danger",
  critical: "danger",
  urgent: "danger",
};

function formatLabel(value) {
  if (!value) return "Unknown";
  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function StatusBadge({ value, labelPrefix }) {
  if (!value) return null;
  const normalized = String(value).toLowerCase();
  const tone = STATUS_TONE_MAP[normalized] || "accent";

  return (
    <span className={`badge badge-${tone}`}>
      {labelPrefix ? `${labelPrefix}: ` : ""}
      {formatLabel(value)}
    </span>
  );
}
