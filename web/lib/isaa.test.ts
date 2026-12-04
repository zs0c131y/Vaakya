import { describe, expect, it } from "vitest"
import {
  ISAA_QUESTIONNAIRE_DETAILS,
  ISAA_SCORE_LEVELS,
  ISAA_SEVERITY_GUIDANCE,
  createIsaaOutcome,
  formatIsaaPercent,
  isaaAnswerLabel,
  isaaSeverityLabel,
  isaaScoreBand,
  ISAA_DOMAINS,
  ISAA_QUESTIONS,
  isaaAnswerOrder,
  isValidEmail,
  nextIsaaQuestionId,
  normalizePhoneNumber,
  parseIsaaAnswers,
  resolveIsaaSeverityLevel,
} from "./isaa"

const completeAnswers = (value: 1 | 2 | 3 | 4 | 5) => ({
  1: value,
  2: value,
  3: value,
  10: value,
  15: value,
  16: value,
  17: value,
  24: value,
  26: value,
  29: value,
  31: value,
  32: value,
  33: value,
  37: value,
})

describe("isValidEmail", () => {
  it("accepts a well-formed address", () => {
    expect(isValidEmail("caregiver@example.com")).toBe(true)
  })

  it("rejects malformed addresses", () => {
    expect(isValidEmail("not-an-email")).toBe(false)
    expect(isValidEmail("a..b@example.com")).toBe(false)
    expect(isValidEmail("@example.com")).toBe(false)
    expect(isValidEmail(`${"a".repeat(250)}@example.com`)).toBe(false)
  })
})

describe("normalizePhoneNumber", () => {
  it("normalizes an Indian mobile number with country code", () => {
    expect(normalizePhoneNumber("+91 98765 43210")).toBe("+919876543210")
  })

  it("keeps a plain national number as digits", () => {
    expect(normalizePhoneNumber("098765 43210")).toBe("09876543210")
  })

  it("rejects numbers that are too short, too long, or invalid", () => {
    expect(normalizePhoneNumber("12345")).toBeNull()
    expect(normalizePhoneNumber("12345678901234567890")).toBeNull()
    expect(normalizePhoneNumber("call me maybe")).toBeNull()
    expect(normalizePhoneNumber("0000000000")).toBeNull()
  })
})

describe("isaaAnswerLabel", () => {
  it("labels the not-applicable answer", () => {
    expect(isaaAnswerLabel(0)).toBe("Not applicable or not observed")
  })

  it("labels a scored answer and an unrecorded one", () => {
    expect(isaaAnswerLabel(3)).toBe("Frequently")
    expect(isaaAnswerLabel(undefined)).toBe("Not recorded")
  })
})

describe("parseIsaaAnswers", () => {
  it("accepts valid partial questionnaire answers", () => {
    expect(parseIsaaAnswers({ 1: 0, 15: 3, 40: 5 })).toEqual({ 1: 0, 15: 3, 40: 5 })
  })

  it("rejects unknown questions, out-of-range answers, and non-numeric values", () => {
    expect(() => parseIsaaAnswers({ 41: 1 })).toThrow("invalid answer")
    expect(() => parseIsaaAnswers({ 1: 6 })).toThrow("invalid answer")
    expect(() => parseIsaaAnswers({ 1: "3" })).toThrow("invalid answer")
    expect(() => parseIsaaAnswers(null)).toThrow("could not be saved")
  })
})

describe("nextIsaaQuestionId", () => {
  it("starts with the first core question", () => {
    expect(nextIsaaQuestionId({})).toBe(1)
  })

  it("follows an elevated answer with a related question", () => {
    // Question 1 (eye contact) answered 3 → related social items come next.
    const next = nextIsaaQuestionId({ 1: 3 })
    expect(next).not.toBeNull()
    expect([2, 3, 4, 5, 7, 8, 9]).toContain(next)
  })

  it("follows up the answer given most recently, not the highest-numbered one", () => {
    // Q4 answered after Q31: Q4's social cluster must come next, not Q31's sensory cluster.
    const answers = { 1: 1, 31: 4, 4: 3 } as const
    expect(nextIsaaQuestionId(answers, [1, 31, 4])).toBe(5)
    expect(nextIsaaQuestionId(answers, [1, 4, 31])).toBe(32)
  })

  it("asks every domain, including emotional and cognitive, before finishing", () => {
    const seed = { value: 7 }
    const random = () => ((seed.value = (seed.value * 1103515245 + 12345) % 2147483648) / 2147483648)
    for (let trial = 0; trial < 300; trial++) {
      const answers: Record<number, 0 | 1 | 2 | 3 | 4 | 5> = {}
      const order: number[] = []
      for (let next = nextIsaaQuestionId(answers, order); next !== null; next = nextIsaaQuestionId(answers, order)) {
        // Avoid the urgent shortcut so the full flow runs.
        answers[next] = (next === 15 || next === 29 ? 1 : 1 + Math.floor(random() * 5)) as 1 | 2 | 3 | 4 | 5
        order.push(next)
      }
      const askedDomains = new Set(order.map((id) => ISAA_QUESTIONS.find((q) => q.id === id)?.domain))
      expect(askedDomains.size).toBe(Object.keys(ISAA_DOMAINS).length)
    }
  })

  it("returns null once the screening is complete", () => {
    const answers: Record<number, 0 | 1 | 2 | 3 | 4 | 5> = { 15: 3, 29: 2 }
    expect(nextIsaaQuestionId(answers)).toBeNull()
  })
})

describe("isaaAnswerOrder", () => {
  it("keeps the recorded order and drops ids that are no longer answered", () => {
    expect(isaaAnswerOrder({ 4: 2, 1: 3 }, [1, 9, 4])).toEqual([1, 4])
  })

  it("treats answers missing from the recorded order as older, in ascending id order", () => {
    expect(isaaAnswerOrder({ 1: 1, 4: 2, 31: 3 })).toEqual([1, 4, 31])
    expect(isaaAnswerOrder({ 1: 1, 4: 2, 31: 3 }, [4])).toEqual([1, 31, 4])
  })
})

describe("createIsaaOutcome", () => {
  it("flags prompt attention for regression or self-injury answers", () => {
    const outcome = createIsaaOutcome({ 15: 3, 29: 1 })
    expect(outcome.recommendation).toBe("prompt_attention")
    expect(outcome.severityLevel).toBe("urgent")
    expect(outcome.completed).toBe(true)
    expect(outcome.confidence).toBe("sufficient")
  })

  it("recommends observation when few areas are elevated", () => {
    const outcome = createIsaaOutcome({ 1: 1, 24: 1 })
    expect(outcome.recommendation).toBe("observe_and_review")
    expect(outcome.severityLevel).toBeNull()
    expect(outcome.completed).toBe(false)
    expect(outcome.confidence).toBe("more_information")
  })

  it("ignores not-applicable answers when scoring", () => {
    const outcome = createIsaaOutcome({ 1: 0, 2: 0, 3: 0 })
    expect(outcome.totalScore).toBe(0)
    expect(outcome.maxScore).toBe(0)
  })

  it("bands a low percent score as not in ASD, with no urgent override", () => {
    const outcome = createIsaaOutcome(completeAnswers(1))
    expect(outcome.percentScore).toBe(20)
    expect(outcome.band).toBe("not_in_asd")
    expect(outcome.recommendation).toBe("observe_and_review")
    expect(outcome.severityLevel).toBe("low")
  })

  it("bands a mid percent score as borderline ASD", () => {
    const outcome = createIsaaOutcome(completeAnswers(2))
    expect(outcome.percentScore).toBe(40)
    expect(outcome.band).toBe("borderline_asd")
    expect(outcome.recommendation).toBe("clinical_discussion")
    expect(outcome.severityLevel).toBe("moderate")
  })

  it("bands a high percent score as traits of ASD even without a safety flag", () => {
    const outcome = createIsaaOutcome({ ...completeAnswers(4), 15: 2, 29: 2 })
    expect(outcome.percentScore).toBeCloseTo(74.29, 1)
    expect(outcome.band).toBe("traits_of_asd")
    expect(outcome.recommendation).toBe("prompt_attention")
    expect(outcome.severityLevel).toBe("high")
  })

  it("overrides a low score band to the urgent tier when a safety flag fires", () => {
    const outcome = createIsaaOutcome({ 15: 3, 1: 1 })
    expect(outcome.band).toBe("traits_of_asd")
    expect(outcome.recommendation).toBe("prompt_attention")
    expect(outcome.severityLevel).toBeNull()
  })
})

describe("questionnaire severity", () => {
  it("resolves legacy completed outcomes that do not store a severity level", () => {
    expect(resolveIsaaSeverityLevel({ completed: true, urgent: true, band: "not_in_asd" })).toBe("urgent")
    expect(resolveIsaaSeverityLevel({ completed: true, band: "traits_of_asd" })).toBe("high")
    expect(resolveIsaaSeverityLevel({ completed: true, band: "borderline_asd" })).toBe("moderate")
    expect(resolveIsaaSeverityLevel({ completed: true, band: "not_in_asd" })).toBe("low")
  })

  it("does not assign a level to an incomplete questionnaire", () => {
    expect(resolveIsaaSeverityLevel({ completed: false, urgent: true, band: "traits_of_asd" })).toBeNull()
  })

  it("provides production labels for each level and pending results", () => {
    expect(isaaSeverityLabel("low")).toBe("Low")
    expect(isaaSeverityLabel("moderate")).toBe("Moderate")
    expect(isaaSeverityLabel("high")).toBe("High")
    expect(isaaSeverityLabel("urgent")).toBe("Urgent")
    expect(isaaSeverityLabel(null)).toBe("Pending")
  })

  it("uses continuous, documented percentage ranges", () => {
    expect(isaaScoreBand(0)).toBe("not_in_asd")
    expect(isaaScoreBand(30.99)).toBe("not_in_asd")
    expect(isaaScoreBand(31)).toBe("borderline_asd")
    expect(isaaScoreBand(70.99)).toBe("borderline_asd")
    expect(isaaScoreBand(71)).toBe("traits_of_asd")
    expect(isaaScoreBand(100)).toBe("traits_of_asd")
    expect(ISAA_SCORE_LEVELS.map(({ range }) => range)).toEqual(["Below 31%", "31% to under 71%", "71% and above"])
    expect(formatIsaaPercent(30.99)).toBe("30.9%")
    expect(formatIsaaPercent(70.99)).toBe("70.9%")
    expect(formatIsaaPercent(71)).toBe("71%")
  })

  it("provides calm, actionable guidance for every result level", () => {
    expect(ISAA_SEVERITY_GUIDANCE.low.professionalSupport).toContain("does not call for an urgent appointment")
    expect(ISAA_SEVERITY_GUIDANCE.moderate.summary).toContain("not an emergency")
    expect(ISAA_SEVERITY_GUIDANCE.high.professionalSupport).toContain("do not need to panic")
    expect(ISAA_SEVERITY_GUIDANCE.urgent.professionalSupport).toContain("Try not to panic")

    Object.values(ISAA_SEVERITY_GUIDANCE).forEach((guidance) => {
      expect(guidance.homeSupport.length).toBeGreaterThan(60)
      expect(guidance.professionalSupport.length).toBeGreaterThan(60)
      expect(guidance.repeatGuidance.length).toBeGreaterThan(60)
      expect(`${guidance.summary} ${guidance.homeSupport} ${guidance.professionalSupport}`).not.toMatch(/can be (fixed|cured)/i)
    })
  })

  it("defines duration, adaptive format, observation context, and repeat expectations", () => {
    expect(ISAA_QUESTIONNAIRE_DETAILS.duration).toContain("5–10 minutes")
    expect(ISAA_QUESTIONNAIRE_DETAILS.format).toContain("adapt")
    expect(ISAA_QUESTIONNAIRE_DETAILS.observation).toContain("everyday situations")
    expect(ISAA_QUESTIONNAIRE_DETAILS.repeat).toContain("no fixed repeat schedule")
  })
})
