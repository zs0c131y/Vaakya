import {
  SCREENING_DOMAINS,
  type LlamaScreeningExtraction,
  type ScreeningAnalysis,
  type ScreeningDomain,
  type ScreeningScore,
} from "@/lib/screening"

type TranscriptMessage = {
  role: "user" | "ai" | "assistant"
  content: string
  screening?: ScreeningAnalysis | null
}

type TranscriptChat = {
  title?: string
  messages?: TranscriptMessage[]
  createdAt?: number | Date
}

const domainLabels: Record<ScreeningDomain, string> = {
  social_communication: "Social communication",
  language_communication: "Language and communication",
  restricted_repetitive: "Repetitive behavior or routines",
  sensory: "Sensory response",
  emotional_regulation: "Emotional regulation",
  adaptive_functioning: "Daily functioning",
}

const redFlagLabels: Record<keyof LlamaScreeningExtraction["red_flags"], string> = {
  language_regression: "Language regression",
  skill_regression: "Skill regression",
  self_harm_or_safety_risk: "Safety risk",
  major_daily_impairment: "Major daily impairment",
}

const recommendationLabels: Record<ScreeningScore["recommendation"], string> = {
  continue_observing: "Continue observing",
  monitor_and_discuss: "Monitor and discuss",
  developmental_check: "Developmental check",
  prompt_referral: "Prompt referral",
}

function cleanText(value: unknown) {
  return String(value || "").replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim()
}

function formatDate(value?: number | Date) {
  if (!value) return "Unknown"
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return "Unknown"
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(date)
}

export function recommendationLabel(value?: ScreeningScore["recommendation"] | string) {
  if (!value) return "Unscored"
  return recommendationLabels[value as ScreeningScore["recommendation"]] || value.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase())
}

export function scoreBreakdown(screening?: ScreeningAnalysis | null) {
  if (!screening?.score || !screening.extraction) return []

  const { extraction, score } = screening
  const lines: string[] = []
  const activeRedFlags = Object.entries(extraction.red_flags)
    .filter(([, active]) => active)
    .map(([key]) => redFlagLabels[key as keyof LlamaScreeningExtraction["red_flags"]])

  if (activeRedFlags.length > 0) {
    lines.push(`Red flags: ${activeRedFlags.join(", ")} (+${score.red_flag_score}).`)
  }

  SCREENING_DOMAINS.forEach((domain) => {
    const domainScore = score.domain_scores?.[domain]
    if (!domainScore) return
    const evidence = extraction.domains[domain]
    const indicators = evidence.indicators.slice(0, 3).join("; ")
    lines.push(`${domainLabels[domain]}: ${domainScore} point${domainScore === 1 ? "" : "s"}${indicators ? ` for ${indicators}` : ""}.`)
  })

  if (lines.length === 0) {
    lines.push("No scored developmental indicators have been captured yet.")
  }

  return lines
}

export function formatTranscript(chat: TranscriptChat) {
  const messages = chat.messages || []
  const latestScreening = [...messages].reverse().find((message) => message.screening)?.screening || null
  const title = cleanText(chat.title) || "Vaakya transcript"
  const lines = [
    title,
    "=".repeat(Math.max(12, title.length)),
    "",
    `Created: ${formatDate(chat.createdAt)}`,
    "Note: Vaakya organizes observations for screening support. It is not a diagnosis or clinical evaluation.",
    "",
  ]

  if (latestScreening) {
    lines.push("Structured Screening Summary", "----------------------------")
    lines.push(`Status: ${recommendationLabel(latestScreening.score.recommendation)}`)
    lines.push(`Score: ${latestScreening.score.total_score}/${latestScreening.score.max_score}`)
    if (latestScreening.score.recommendation_reason) lines.push(`Reason: ${latestScreening.score.recommendation_reason}`)
    scoreBreakdown(latestScreening).forEach((item) => lines.push(`- ${item}`))
    lines.push("")
  }

  lines.push("Conversation", "------------")
  messages
    .filter((message) => cleanText(message.content))
    .forEach((message, index) => {
      const speaker = message.role === "user" ? "Caregiver" : "Vaakya"
      lines.push("", `${index + 1}. ${speaker}`, cleanText(message.content))
      if (message.screening) {
        lines.push("")
        lines.push(`Screening status: ${recommendationLabel(message.screening.score.recommendation)} (${message.screening.score.total_score}/${message.screening.score.max_score})`)
        scoreBreakdown(message.screening).forEach((item) => lines.push(`- ${item}`))
      }
    })

  return `${lines.join("\n").trim()}\n`
}

export function safeTranscriptFileName(title?: string) {
  const base = cleanText(title) || "vaakya-transcript"
  return `${base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "vaakya-transcript"}.txt`
}
