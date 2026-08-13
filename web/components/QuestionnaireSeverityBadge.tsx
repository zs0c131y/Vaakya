import { isaaSeverityLabel, type IsaaSeverityLevel } from "@/lib/isaa"

const SEVERITY_TONES: Record<IsaaSeverityLevel, string> = {
  low: "stamp-ok",
  moderate: "stamp-terra",
  high: "stamp-danger",
  urgent: "stamp-urgent",
}

export default function QuestionnaireSeverityBadge({
  level,
  className = "",
  prefix = "Questionnaire severity",
  showPending = false,
}: {
  level?: IsaaSeverityLevel | null
  className?: string
  prefix?: string
  showPending?: boolean
}) {
  if (!level && !showPending) return null

  const label = isaaSeverityLabel(level)
  const tone = level ? SEVERITY_TONES[level] : ""

  return (
    <span
      className={`stamp ${tone} ${className}`.trim()}
      data-severity-level={level || "pending"}
      aria-label={`${prefix}: ${label}`}
    >
      {prefix}: {label}
    </span>
  )
}
