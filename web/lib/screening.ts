export type ScreeningDomain =
  | "social_communication"
  | "language_communication"
  | "restricted_repetitive"
  | "sensory"
  | "emotional_regulation"
  | "adaptive_functioning"

export type EvidenceStrength = "none" | "mild" | "moderate" | "strong"
export type ScoringRecommendation = "continue_observing" | "monitor_and_discuss" | "developmental_check" | "prompt_referral"

export type DomainEvidence = {
  present: boolean
  strength: EvidenceStrength
  indicators: string[]
  caregiver_quotes: string[]
  age_relevance: "typical" | "unclear" | "possibly_atypical" | "atypical" | "unknown"
  notes: string
}

export type LlamaScreeningExtraction = {
  schema_version: "vaakya.screening.v1"
  child: {
    age_months: number | null
    age_text: string | null
    gender: string | null
  }
  encounter: {
    source: "typed" | "voice" | "mixed" | "unknown"
    language: string | null
    transcript_summary: string
  }
  domains: Record<ScreeningDomain, DomainEvidence>
  red_flags: {
    language_regression: boolean
    skill_regression: boolean
    self_harm_or_safety_risk: boolean
    major_daily_impairment: boolean
  }
  protective_or_contextual_factors: string[]
  missing_information: string[]
  llama_confidence: "low" | "medium" | "high"
  classifier_training_notes: string
}

export type ScreeningScore = {
  schema_version: "vaakya.score.v1"
  total_score: number
  max_score: number
  affected_domain_count: number
  behavior_indicator_count: number
  recommendation: ScoringRecommendation
  recommendation_reason: string
  domain_scores: Record<ScreeningDomain, number>
  red_flag_score: number
  needs_prompt_clinical_attention: boolean
}

export type ClassifierTrainingRecord = {
  schema_version: "vaakya.classifier_record.v2"
  created_at: string
  input: {
    conversation_text: string
    latest_user_message: string
    latest_assistant_reply: string
  }
  latest_extraction_from_llama: LlamaScreeningExtraction
  labels_from_llama: LlamaScreeningExtraction
  deterministic_score: ScreeningScore
  target_placeholders: {
    clinician_confirmed_asd: null
    clinician_referral_needed: null
    clinician_severity_level: null
    validated_instrument: null
  }
}

export type ScreeningAnalysis = {
  schema_version: "vaakya.analysis.v1"
  latest_extraction?: LlamaScreeningExtraction
  extraction: LlamaScreeningExtraction
  score: ScreeningScore
  classifier_record: ClassifierTrainingRecord
  storage?: {
    saved: boolean
    path: string | null
    error?: string
  }
}

export const SCREENING_DOMAINS: ScreeningDomain[] = [
  "social_communication",
  "language_communication",
  "restricted_repetitive",
  "sensory",
  "emotional_regulation",
  "adaptive_functioning",
]

const STRENGTH_SCORE: Record<EvidenceStrength, number> = {
  none: 0,
  mild: 1,
  moderate: 2,
  strong: 3,
}

const AGE_RELEVANCE_RANK: Record<DomainEvidence["age_relevance"], number> = {
  unknown: 0,
  typical: 1,
  unclear: 2,
  possibly_atypical: 3,
  atypical: 4,
}

const QUOTE_STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "but",
  "by",
  "can",
  "for",
  "from",
  "has",
  "have",
  "he",
  "her",
  "him",
  "his",
  "i",
  "in",
  "is",
  "it",
  "my",
  "of",
  "or",
  "our",
  "she",
  "that",
  "the",
  "their",
  "they",
  "this",
  "to",
  "was",
  "we",
  "with",
  "you",
])

export function emptyDomainEvidence(): DomainEvidence {
  return {
    present: false,
    strength: "none",
    indicators: [],
    caregiver_quotes: [],
    age_relevance: "unknown",
    notes: "",
  }
}

function contentTokens(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 2 && !QUOTE_STOPWORDS.has(token))
}

export function quoteSupportsDomainEvidence(quote: string, evidence: Pick<DomainEvidence, "indicators" | "notes">) {
  const quoteTokens = contentTokens(quote)
  if (quoteTokens.length === 0) return false

  const evidenceText = [...evidence.indicators, evidence.notes].join(" ")
  const evidenceTokens = new Set(contentTokens(evidenceText))
  if (evidenceTokens.size === 0) return true

  const overlap = quoteTokens.filter((token) => evidenceTokens.has(token)).length
  return overlap >= Math.min(2, quoteTokens.length)
}

function sanitizeDomainEvidenceQuotes(value: DomainEvidence): DomainEvidence {
  const caregiverQuotes = value.caregiver_quotes.filter((quote) => quoteSupportsDomainEvidence(quote, value))
  return {
    ...value,
    caregiver_quotes: caregiverQuotes,
  }
}

// normalizeExtraction is fed raw LLM JSON, so every field may be missing or
// partial. This input type reflects that; the output is always complete.
export type ScreeningExtractionInput = Omit<Partial<LlamaScreeningExtraction>, "domains" | "red_flags"> & {
  domains?: Partial<Record<ScreeningDomain, Partial<DomainEvidence>>>
  red_flags?: Partial<LlamaScreeningExtraction["red_flags"]>
}

export function normalizeExtraction(raw: ScreeningExtractionInput): LlamaScreeningExtraction {
  const domains = SCREENING_DOMAINS.reduce(
    (acc, domain) => {
      const value = raw.domains?.[domain]
      acc[domain] = {
        ...emptyDomainEvidence(),
        ...(value || {}),
        indicators: Array.isArray(value?.indicators) ? value.indicators.filter(Boolean) : [],
        caregiver_quotes: Array.isArray(value?.caregiver_quotes) ? value.caregiver_quotes.filter(Boolean) : [],
      }
      if (!["none", "mild", "moderate", "strong"].includes(acc[domain].strength)) {
        acc[domain].strength = acc[domain].present ? "mild" : "none"
      }
      acc[domain] = sanitizeDomainEvidenceQuotes(acc[domain])
      return acc
    },
    {} as Record<ScreeningDomain, DomainEvidence>,
  )

  return {
    schema_version: "vaakya.screening.v1",
    child: {
      age_months: typeof raw.child?.age_months === "number" ? raw.child.age_months : null,
      age_text: raw.child?.age_text || null,
      gender: raw.child?.gender || null,
    },
    encounter: {
      source: raw.encounter?.source || "unknown",
      language: raw.encounter?.language || null,
      transcript_summary: raw.encounter?.transcript_summary || "",
    },
    domains,
    red_flags: {
      language_regression: Boolean(raw.red_flags?.language_regression),
      skill_regression: Boolean(raw.red_flags?.skill_regression),
      self_harm_or_safety_risk: Boolean(raw.red_flags?.self_harm_or_safety_risk),
      major_daily_impairment: Boolean(raw.red_flags?.major_daily_impairment),
    },
    protective_or_contextual_factors: Array.isArray(raw.protective_or_contextual_factors)
      ? raw.protective_or_contextual_factors.filter(Boolean)
      : [],
    missing_information: Array.isArray(raw.missing_information) ? raw.missing_information.filter(Boolean) : [],
    llama_confidence: raw.llama_confidence || "low",
    classifier_training_notes: raw.classifier_training_notes || "",
  }
}

export function scoreScreening(extraction: LlamaScreeningExtraction): ScreeningScore {
  const domainScores = SCREENING_DOMAINS.reduce(
    (acc, domain) => {
      const evidence = extraction.domains[domain]
      let score = evidence.present ? STRENGTH_SCORE[evidence.strength] : 0
      if (evidence.age_relevance === "atypical") score += 1
      if (evidence.age_relevance === "typical") score = Math.max(0, score - 1)
      acc[domain] = Math.min(score, 4)
      return acc
    },
    {} as Record<ScreeningDomain, number>,
  )

  const affectedDomainCount = SCREENING_DOMAINS.filter((domain) => domainScores[domain] > 0).length
  const behaviorIndicatorCount = SCREENING_DOMAINS.reduce(
    (count, domain) => count + extraction.domains[domain].indicators.length,
    0,
  )
  const redFlagScore =
    (extraction.red_flags.language_regression ? 5 : 0) +
    (extraction.red_flags.skill_regression ? 5 : 0) +
    (extraction.red_flags.self_harm_or_safety_risk ? 5 : 0) +
    (extraction.red_flags.major_daily_impairment ? 3 : 0)

  const totalScore = Object.values(domainScores).reduce((sum, score) => sum + score, 0) + redFlagScore
  const hasPromptRedFlag =
    extraction.red_flags.language_regression ||
    extraction.red_flags.skill_regression ||
    extraction.red_flags.self_harm_or_safety_risk

  let recommendation: ScoringRecommendation = "continue_observing"
  let reason = "Limited atypical evidence has been captured so far."

  if (hasPromptRedFlag) {
    recommendation = "prompt_referral"
    reason = "A regression or safety red flag was captured and should be checked promptly."
  } else if (affectedDomainCount >= 2 && behaviorIndicatorCount >= 3) {
    recommendation = "developmental_check"
    reason = "Three or more indicators across at least two developmental domains were captured."
  } else if (totalScore >= 4 || affectedDomainCount >= 2) {
    recommendation = "monitor_and_discuss"
    reason = "Some developmental concerns were captured, but the information is still incomplete."
  }

  return {
    schema_version: "vaakya.score.v1",
    total_score: totalScore,
    max_score: 42,
    affected_domain_count: affectedDomainCount,
    behavior_indicator_count: behaviorIndicatorCount,
    recommendation,
    recommendation_reason: reason,
    domain_scores: domainScores,
    red_flag_score: redFlagScore,
    needs_prompt_clinical_attention: hasPromptRedFlag || recommendation === "prompt_referral",
  }
}

function uniqueStrings(values: string[]) {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)))
}

function strongerEvidenceStrength(a: EvidenceStrength, b: EvidenceStrength): EvidenceStrength {
  return STRENGTH_SCORE[a] >= STRENGTH_SCORE[b] ? a : b
}

function strongerAgeRelevance(a: DomainEvidence["age_relevance"], b: DomainEvidence["age_relevance"]) {
  return AGE_RELEVANCE_RANK[a] >= AGE_RELEVANCE_RANK[b] ? a : b
}

export function mergeScreeningExtractions(
  previous: LlamaScreeningExtraction | null | undefined,
  latest: LlamaScreeningExtraction,
): LlamaScreeningExtraction {
  if (!previous) return latest

  const domains = SCREENING_DOMAINS.reduce(
    (acc, domain) => {
      const prior = previous.domains[domain]
      const next = latest.domains[domain]
      const present = prior.present || next.present
      acc[domain] = {
        present,
        strength: present ? strongerEvidenceStrength(prior.strength, next.strength) : "none",
        indicators: uniqueStrings([...prior.indicators, ...next.indicators]),
        caregiver_quotes: uniqueStrings([...prior.caregiver_quotes, ...next.caregiver_quotes]).slice(-8),
        age_relevance: strongerAgeRelevance(prior.age_relevance, next.age_relevance),
        notes: uniqueStrings([prior.notes, next.notes]).join(" "),
      }
      return acc
    },
    {} as Record<ScreeningDomain, DomainEvidence>,
  )

  return {
    schema_version: "vaakya.screening.v1",
    child: {
      age_months: latest.child.age_months ?? previous.child.age_months,
      age_text: latest.child.age_text ?? previous.child.age_text,
      gender: latest.child.gender ?? previous.child.gender,
    },
    encounter: {
      source: latest.encounter.source === "unknown" ? previous.encounter.source : latest.encounter.source,
      language: latest.encounter.language ?? previous.encounter.language,
      transcript_summary: uniqueStrings([
        previous.encounter.transcript_summary,
        latest.encounter.transcript_summary,
      ]).join(" "),
    },
    domains,
    red_flags: {
      language_regression: previous.red_flags.language_regression || latest.red_flags.language_regression,
      skill_regression: previous.red_flags.skill_regression || latest.red_flags.skill_regression,
      self_harm_or_safety_risk:
        previous.red_flags.self_harm_or_safety_risk || latest.red_flags.self_harm_or_safety_risk,
      major_daily_impairment: previous.red_flags.major_daily_impairment || latest.red_flags.major_daily_impairment,
    },
    protective_or_contextual_factors: uniqueStrings([
      ...previous.protective_or_contextual_factors,
      ...latest.protective_or_contextual_factors,
    ]),
    missing_information: latest.missing_information.length > 0 ? latest.missing_information : previous.missing_information,
    llama_confidence:
      latest.llama_confidence === "high" || previous.llama_confidence === "high"
        ? "high"
        : latest.llama_confidence === "medium" || previous.llama_confidence === "medium"
          ? "medium"
          : "low",
    classifier_training_notes: uniqueStrings([
      previous.classifier_training_notes,
      latest.classifier_training_notes,
    ]).join(" "),
  }
}

export function buildClassifierRecord(args: {
  latestExtraction: LlamaScreeningExtraction
  extraction: LlamaScreeningExtraction
  score: ScreeningScore
  conversationText: string
  latestUserMessage: string
  latestAssistantReply: string
}): ClassifierTrainingRecord {
  return {
    schema_version: "vaakya.classifier_record.v2",
    created_at: new Date().toISOString(),
    input: {
      conversation_text: args.conversationText,
      latest_user_message: args.latestUserMessage,
      latest_assistant_reply: args.latestAssistantReply,
    },
    latest_extraction_from_llama: args.latestExtraction,
    labels_from_llama: args.extraction,
    deterministic_score: args.score,
    target_placeholders: {
      clinician_confirmed_asd: null,
      clinician_referral_needed: null,
      clinician_severity_level: null,
      validated_instrument: null,
    },
  }
}
