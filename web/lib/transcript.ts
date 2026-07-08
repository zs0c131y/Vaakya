import {
  SCREENING_DOMAINS,
  type LlamaScreeningExtraction,
  type ScreeningAnalysis,
  type ScreeningDomain,
  type ScreeningScore,
} from "@/lib/screening"
import { deidentifiedSessionTitle, deidentifyText } from "@/lib/deidentify"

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

type TranscriptOptions = {
  deidentified?: boolean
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

function escapeHtml(value: unknown) {
  return cleanText(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function paragraphs(value: unknown) {
  const text = escapeHtml(value)
  if (!text) return ""
  return text
    .split(/\n{2,}/)
    .map((block) => `<p>${block.replace(/\n/g, "<br>")}</p>`)
    .join("")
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

export function formatTranscriptHtml(chat: TranscriptChat, options: TranscriptOptions = {}) {
  const messages = chat.messages || []
  const latestScreening = [...messages].reverse().find((message) => message.screening)?.screening || null
  const title = options.deidentified ? deidentifiedSessionTitle() : cleanText(chat.title) || "Vaakya transcript"
  const created = formatDate(chat.createdAt)
  const status = latestScreening ? recommendationLabel(latestScreening.score.recommendation) : "Unscored"
  const score = latestScreening ? `${latestScreening.score.total_score}/${latestScreening.score.max_score}` : "Not available"
  const summaryItems = latestScreening ? scoreBreakdown(latestScreening) : []
  const conversation = messages
    .filter((message) => cleanText(message.content))
    .map((message, index) => {
      const speaker = message.role === "user" ? "Caregiver" : "Vaakya"
      const isCaregiver = speaker === "Caregiver"
      const screening = message.screening
        ? `<aside class="message-screening">
            <strong>${escapeHtml(recommendationLabel(message.screening.score.recommendation))}</strong>
            <span>${escapeHtml(`${message.screening.score.total_score}/${message.screening.score.max_score}`)}</span>
            <ul>${scoreBreakdown(message.screening).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
          </aside>`
        : ""
      return `<article class="message ${isCaregiver ? "caregiver" : "vaakya"}">
        <div class="avatar">${isCaregiver ? "C" : "V"}</div>
        <div class="bubble">
          <div class="speaker">${index + 1}. ${speaker}</div>
          <div class="copy">${paragraphs(options.deidentified ? deidentifyText(message.content) : message.content)}</div>
          ${screening}
        </div>
      </article>`
    })
    .join("")

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} | Vaakya transcript</title>
  <style>
    :root {
      --canvas: #fbf9f6;
      --card: #ffffff;
      --oat: #f3ede5;
      --espresso: #2d2422;
      --body: #4a403c;
      --taupe: #7a6f6c;
      --line: rgba(45, 36, 34, 0.12);
      --line-faint: rgba(45, 36, 34, 0.07);
      --terra: #d26941;
      --terra-deep: #b5502d;
      --peach: #fceddd;
      --crimson: #a73c3c;
      --crimson-wash: #f6e5e2;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--canvas);
      color: var(--body);
      font-family: Nunito, Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      line-height: 1.6;
    }
    .page { max-width: 1040px; margin: 0 auto; padding: 40px 24px 56px; }
    .brand {
      display: flex; align-items: center; gap: 14px; padding-bottom: 24px;
      border-bottom: 1px solid var(--line);
    }
    .mark {
      width: 48px; height: 48px; border-radius: 14px; display: grid; place-items: center;
      background: var(--terra); color: #fff8f2; font-family: Georgia, serif; font-size: 24px; font-weight: 700;
    }
    .brand-name { margin: 0; color: var(--espresso); font-family: Georgia, serif; font-size: 28px; line-height: 1; }
    .brand-subtitle { margin: 4px 0 0; color: var(--taupe); font-size: 12px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
    .hero {
      margin-top: 28px; padding: 28px; border: 1px solid var(--line-faint); border-radius: 20px;
      background: var(--card); box-shadow: 0 18px 44px -28px rgba(45, 36, 34, .22);
    }
    .eyebrow { margin: 0 0 10px; color: var(--terra-deep); font-size: 12px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
    h1 { margin: 0; color: var(--espresso); font-family: Georgia, serif; font-size: clamp(34px, 5vw, 52px); line-height: 1.08; font-weight: 500; }
    .lede { margin: 14px 0 0; max-width: 760px; color: var(--taupe); font-size: 15px; }
    .meta-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 24px; }
    .meta { padding: 14px 16px; border: 1px solid var(--line-faint); border-radius: 14px; background: #fdfbf8; }
    .meta span { display: block; color: var(--taupe); font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
    .meta strong { display: block; margin-top: 4px; color: var(--espresso); font-size: 16px; }
    .section { margin-top: 24px; border: 1px solid var(--line-faint); border-radius: 18px; background: var(--card); overflow: hidden; }
    .section-header { padding: 20px 24px; border-bottom: 1px solid var(--line-faint); }
    h2 { margin: 0; color: var(--espresso); font-size: 22px; line-height: 1.2; }
    .section-header p { margin: 6px 0 0; color: var(--taupe); font-size: 14px; }
    .summary { padding: 22px 24px; }
    .status-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
    .badge { display: inline-flex; align-items: center; border-radius: 999px; padding: 7px 12px; background: var(--crimson-wash); color: var(--crimson); font-size: 13px; font-weight: 800; }
    .score { border-radius: 999px; padding: 7px 12px; background: var(--peach); color: var(--terra-deep); font-weight: 800; }
    ul { margin: 0; padding-left: 22px; }
    li + li { margin-top: 6px; }
    .conversation { padding: 22px 24px; }
    .message { display: flex; gap: 14px; align-items: flex-start; margin-bottom: 18px; }
    .message.caregiver { flex-direction: row-reverse; }
    .avatar {
      width: 36px; height: 36px; border-radius: 999px; display: grid; place-items: center;
      background: var(--oat); color: var(--terra-deep); font-weight: 900; flex: 0 0 auto;
    }
    .vaakya .avatar { background: #fadcbf; }
    .bubble { max-width: 760px; padding: 16px 18px; border-radius: 16px; border: 1px solid var(--line); background: #fff; }
    .vaakya .bubble { background: var(--peach); border-color: rgba(210,105,65,.18); }
    .caregiver .bubble { background: #fff; }
    .speaker { color: var(--taupe); font-size: 11px; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; }
    .copy { margin-top: 8px; color: var(--body); font-size: 15px; }
    .copy p { margin: 0; }
    .copy p + p { margin-top: 10px; }
    .message-screening { margin-top: 12px; padding: 12px; border-radius: 12px; background: rgba(255,255,255,.7); color: var(--taupe); font-size: 12px; }
    .message-screening strong { color: var(--espresso); }
    .message-screening span { margin-left: 8px; color: var(--terra-deep); font-weight: 800; }
    .message-screening ul { margin-top: 8px; }
    .notice { margin-top: 24px; padding: 16px 18px; border-radius: 14px; background: var(--oat); color: var(--taupe); font-size: 13px; }
    @media print {
      body { background: #fff; }
      .page { max-width: none; padding: 24px; }
      .section, .hero { box-shadow: none; break-inside: avoid; }
      .message { break-inside: avoid; }
    }
    @media (max-width: 720px) {
      .page { padding: 24px 14px 40px; }
      .hero { padding: 22px; }
      .meta-grid { grid-template-columns: 1fr; }
      .bubble { max-width: calc(100vw - 96px); }
    }
  </style>
</head>
<body>
  <main class="page">
    <header class="brand">
      <div class="mark">V</div>
      <div>
        <p class="brand-name">Vaakya</p>
        <p class="brand-subtitle">Screening support transcript</p>
      </div>
    </header>

    <section class="hero">
      <p class="eyebrow">Session record</p>
      <h1>${escapeHtml(title)}</h1>
      <p class="lede">Vaakya organizes caregiver observations for screening support. This transcript is not a diagnosis or clinical evaluation.</p>
      <div class="meta-grid">
        <div class="meta"><span>Created</span><strong>${escapeHtml(created)}</strong></div>
        <div class="meta"><span>Status</span><strong>${escapeHtml(status)}</strong></div>
        <div class="meta"><span>Score</span><strong>${escapeHtml(score)}</strong></div>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <h2>Structured screening summary</h2>
        <p>Generated from the conversation for clinician-led review.</p>
      </div>
      <div class="summary">
        <div class="status-row">
          <span class="badge">${escapeHtml(status)}</span>
          <span class="score">${escapeHtml(score)}</span>
        </div>
        ${
          latestScreening?.score.recommendation_reason
            ? `<p>${escapeHtml(latestScreening.score.recommendation_reason)}</p>`
            : "<p>No structured score has been generated for this session.</p>"
        }
        ${summaryItems.length > 0 ? `<ul>${summaryItems.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : ""}
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <h2>Conversation transcript</h2>
        <p>Caregiver and Vaakya messages in order.</p>
      </div>
      <div class="conversation">
        ${conversation || "<p>No conversation messages were available.</p>"}
      </div>
    </section>

    <p class="notice">For medical emergencies or urgent safety concerns, contact local emergency services or a qualified clinician promptly.</p>
  </main>
</body>
</html>`
}

export function formatTranscript(chat: TranscriptChat, options: TranscriptOptions = {}) {
  return formatTranscriptHtml(chat, options)
}

export function safeTranscriptFileName(title?: string) {
  const base = cleanText(title) || "vaakya-transcript"
  return `${base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "vaakya-transcript"}.html`
}
