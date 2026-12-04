// Feature construction for the review-support classifiers. This must stay identical to
// ml/vaakya_ml/features.py: the models were trained on the Python version, and
// test/classifier.test.ts checks both against a parity fixture written at training time.
import { ISAA_DOMAINS, ISAA_QUESTIONS, isScreeningComplete, type IsaaAnswer, type IsaaDomain } from "@/lib/isaa"
import type { LlamaScreeningExtraction, ScreeningDomain } from "@/lib/screening"

const NOT_APPLICABLE = 0
const SPEECH_LOSS_ITEM = 15
const SELF_INJURY_ITEM = 29
const DOMAIN_ORDER = Object.keys(ISAA_DOMAINS) as IsaaDomain[]

export function isaaFeatures(answers: Record<number, IsaaAnswer>, ageYears?: number | null): number[] {
  const has = (id: number) => answers[id] !== undefined
  const value = (id: number): number => answers[id] ?? NOT_APPLICABLE
  const row: number[] = []

  for (const q of ISAA_QUESTIONS) row.push(value(q.id) > 0 ? value(q.id) : NaN)
  for (const q of ISAA_QUESTIONS) row.push(has(q.id) && value(q.id) === NOT_APPLICABLE ? 1 : 0)

  let elevatedDomains = 0
  for (const domain of DOMAIN_ORDER) {
    const items = ISAA_QUESTIONS.filter((q) => q.domain === domain)
    const scored = items.map((q) => value(q.id)).filter((v) => v > 0)
    const elevated = scored.filter((v) => v >= 3).length
    if (elevated) elevatedDomains += 1
    row.push(
      scored.length ? scored.reduce((a, b) => a + b, 0) / scored.length : NaN,
      scored.length ? Math.max(...scored) : NaN,
      scored.length,
      elevated,
      items.filter((q) => has(q.id) && value(q.id) === NOT_APPLICABLE).length,
    )
  }

  const given = Object.values(answers) as number[]
  const scoredAll = given.filter((v) => v > 0)
  const total = scoredAll.reduce((a, b) => a + b, 0)
  row.push(
    given.length,
    scoredAll.length,
    given.filter((v) => v === NOT_APPLICABLE).length,
    total,
    scoredAll.length ? (total / (scoredAll.length * 5)) * 100 : NaN,
    scoredAll.filter((v) => v >= 3).length,
    elevatedDomains,
    value(SPEECH_LOSS_ITEM) >= 3 ? 1 : 0,
    value(SELF_INJURY_ITEM) >= 3 ? 1 : 0,
    isScreeningComplete(answers) ? 1 : 0,
    typeof ageYears === "number" && Number.isFinite(ageYears) && ageYears > 0 ? ageYears : NaN,
  )
  return row
}

const SCREENING_DOMAIN_ORDER: ScreeningDomain[] = [
  "social_communication",
  "language_communication",
  "restricted_repetitive",
  "sensory",
  "emotional_regulation",
  "adaptive_functioning",
]
const STRENGTH: Record<string, number> = { none: 0, mild: 1, moderate: 2, strong: 3 }
const AGE_RELEVANCE: Record<string, number> = { unknown: 0, typical: 1, unclear: 2, possibly_atypical: 3, atypical: 4 }
const CONFIDENCE: Record<string, number> = { low: 0, medium: 1, high: 2 }
const RED_FLAGS = ["language_regression", "skill_regression", "self_harm_or_safety_risk", "major_daily_impairment"] as const
const MAX_INDICATORS = 10

type ExtractionLike = {
  child?: Partial<LlamaScreeningExtraction["child"]> | null
  domains?: Partial<Record<ScreeningDomain, Partial<LlamaScreeningExtraction["domains"][ScreeningDomain]>>> | null
  red_flags?: Partial<LlamaScreeningExtraction["red_flags"]> | null
  llama_confidence?: string | null
}

export function conversationFeatures(extraction: ExtractionLike): number[] {
  const row: number[] = []
  let affected = 0
  let indicatorTotal = 0
  let appTotal = 0
  let withInformation = 0
  for (const domain of SCREENING_DOMAIN_ORDER) {
    const evidence = extraction.domains?.[domain] ?? {}
    const present = Boolean(evidence.present)
    const strength = present ? STRENGTH[evidence.strength ?? "none"] ?? 0 : 0
    const relevanceName = evidence.age_relevance ?? "unknown"
    const relevance = AGE_RELEVANCE[relevanceName] ?? 0
    const indicators = Math.min((evidence.indicators ?? []).length, MAX_INDICATORS)
    // Mirrors the per-domain score in scoreScreening (lib/screening.ts).
    let appScore = strength
    if (relevanceName === "atypical") appScore += 1
    if (relevanceName === "typical") appScore = Math.max(0, appScore - 1)
    appScore = Math.min(appScore, 4)
    if (appScore > 0) affected += 1
    indicatorTotal += indicators
    appTotal += appScore
    if (present || relevance > 0) withInformation += 1
    row.push(strength, relevance, indicators, appScore)
  }
  const flags = RED_FLAGS.map((flag) => (extraction.red_flags?.[flag] ? 1 : 0))
  const redFlagScore = 5 * (flags[0] + flags[1] + flags[2]) + 3 * flags[3]
  const ageMonths = extraction.child?.age_months
  row.push(
    ...flags,
    affected,
    indicatorTotal,
    appTotal + redFlagScore,
    withInformation,
    typeof ageMonths === "number" && Number.isFinite(ageMonths) && ageMonths > 0 ? ageMonths : NaN,
    CONFIDENCE[extraction.llama_confidence ?? "low"] ?? 0,
  )
  return row
}
