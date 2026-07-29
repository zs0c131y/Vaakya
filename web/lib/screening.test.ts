import { describe, expect, it } from "vitest"
import {
  mergeScreeningExtractions,
  normalizeExtraction,
  quoteSupportsDomainEvidence,
  scoreScreening,
  SCREENING_DOMAINS,
} from "./screening"

describe("normalizeExtraction", () => {
  it("fills every domain with empty evidence when given nothing", () => {
    const extraction = normalizeExtraction({})
    for (const domain of SCREENING_DOMAINS) {
      expect(extraction.domains[domain]).toEqual({
        present: false,
        strength: "none",
        indicators: [],
        caregiver_quotes: [],
        age_relevance: "unknown",
        notes: "",
      })
    }
    expect(extraction.red_flags).toEqual({
      language_regression: false,
      skill_regression: false,
      self_harm_or_safety_risk: false,
      major_daily_impairment: false,
    })
    expect(extraction.llama_confidence).toBe("low")
  })

  it("coerces an invalid strength based on presence", () => {
    const extraction = normalizeExtraction({
      domains: {
        sensory: { present: true, strength: "extreme" as never, indicators: [], caregiver_quotes: [], age_relevance: "unknown", notes: "" },
        restricted_repetitive: undefined,
      },
    })
    expect(extraction.domains.sensory.strength).toBe("mild")
    expect(extraction.domains.emotional_regulation.strength).toBe("none")
  })

  it("drops caregiver quotes that do not support their domain evidence", () => {
    const extraction = normalizeExtraction({
      domains: {
        social_communication: {
          present: true,
          strength: "moderate",
          indicators: ["limited eye contact"],
          caregiver_quotes: ["he avoids eye contact with us", "what is the weather today"],
          age_relevance: "atypical",
          notes: "caregiver reports reduced gaze",
        },
      },
    })
    expect(extraction.domains.social_communication.caregiver_quotes).toEqual([
      "he avoids eye contact with us",
    ])
  })
})

describe("quoteSupportsDomainEvidence", () => {
  it("accepts a quote sharing content words with the evidence", () => {
    expect(
      quoteSupportsDomainEvidence("she flaps her hands when excited", {
        indicators: ["hand flapping when excited"],
        notes: "",
      }),
    ).toBe(true)
  })

  it("rejects an unrelated quote", () => {
    expect(
      quoteSupportsDomainEvidence("am I autistic", {
        indicators: ["hand flapping", "rocking"],
        notes: "repetitive motor movements",
      }),
    ).toBe(false)
  })

  it("accepts any quote when there is no evidence text to match against", () => {
    expect(quoteSupportsDomainEvidence("anything at all", { indicators: [], notes: "" })).toBe(true)
  })
})

describe("scoreScreening", () => {
  it("recommends continued observation for an empty extraction", () => {
    const score = scoreScreening(normalizeExtraction({}))
    expect(score.total_score).toBe(0)
    expect(score.affected_domain_count).toBe(0)
    expect(score.recommendation).toBe("continue_observing")
    expect(score.needs_prompt_clinical_attention).toBe(false)
  })

  it("escalates to prompt referral on a regression red flag", () => {
    const score = scoreScreening(normalizeExtraction({ red_flags: { language_regression: true } }))
    expect(score.recommendation).toBe("prompt_referral")
    expect(score.red_flag_score).toBe(5)
    expect(score.needs_prompt_clinical_attention).toBe(true)
  })

  it("recommends a developmental check for 3+ indicators across 2+ domains", () => {
    const extraction = normalizeExtraction({
      domains: {
        social_communication: {
          present: true,
          strength: "moderate",
          indicators: ["limited eye contact"],
          caregiver_quotes: [],
          age_relevance: "atypical",
          notes: "",
        },
        language_communication: {
          present: true,
          strength: "mild",
          indicators: ["echolalia", "few spontaneous words"],
          caregiver_quotes: [],
          age_relevance: "unclear",
          notes: "",
        },
      },
    })
    const score = scoreScreening(extraction)
    expect(score.affected_domain_count).toBe(2)
    expect(score.behavior_indicator_count).toBe(3)
    expect(score.recommendation).toBe("developmental_check")
  })

  it("recommends monitoring when evidence stays below referral thresholds", () => {
    const extraction = normalizeExtraction({
      domains: {
        sensory: {
          present: true,
          strength: "strong",
          indicators: ["covers ears at loud sounds"],
          caregiver_quotes: [],
          age_relevance: "possibly_atypical",
          notes: "",
        },
      },
    })
    const score = scoreScreening(extraction)
    expect(score.total_score).toBe(3)
    expect(score.recommendation).toBe("continue_observing")
  })
})

describe("mergeScreeningExtractions", () => {
  it("returns the latest extraction when there is no previous one", () => {
    const latest = normalizeExtraction({ red_flags: { language_regression: true } })
    expect(mergeScreeningExtractions(null, latest)).toBe(latest)
  })

  it("keeps the stronger evidence and ORs red flags across runs", () => {
    const previous = normalizeExtraction({
      domains: {
        sensory: {
          present: true,
          strength: "mild",
          indicators: ["covers ears"],
          caregiver_quotes: [],
          age_relevance: "unclear",
          notes: "first note",
        },
      },
      red_flags: { major_daily_impairment: true },
    })
    const latest = normalizeExtraction({
      domains: {
        sensory: {
          present: true,
          strength: "strong",
          indicators: ["avoids bright light"],
          caregiver_quotes: [],
          age_relevance: "atypical",
          notes: "second note",
        },
      },
    })

    const merged = mergeScreeningExtractions(previous, latest)

    expect(merged.domains.sensory.strength).toBe("strong")
    expect(merged.domains.sensory.age_relevance).toBe("atypical")
    expect(merged.domains.sensory.indicators).toEqual(["covers ears", "avoids bright light"])
    expect(merged.red_flags.major_daily_impairment).toBe(true)
  })
})
