import { describe, expect, it } from "vitest"
import {
  createIsaaOutcome,
  isaaAnswerLabel,
  isValidEmail,
  nextIsaaQuestionId,
  normalizePhoneNumber,
} from "./isaa"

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

  it("returns null once the screening is complete", () => {
    const answers: Record<number, 0 | 1 | 2 | 3 | 4 | 5> = { 15: 3, 29: 2 }
    expect(nextIsaaQuestionId(answers)).toBeNull()
  })
})

describe("createIsaaOutcome", () => {
  it("flags prompt attention for regression or self-injury answers", () => {
    const outcome = createIsaaOutcome({ 15: 3, 29: 1 })
    expect(outcome.recommendation).toBe("prompt_attention")
    expect(outcome.completed).toBe(true)
    expect(outcome.confidence).toBe("sufficient")
  })

  it("recommends observation when few areas are elevated", () => {
    const outcome = createIsaaOutcome({ 1: 1, 24: 1 })
    expect(outcome.recommendation).toBe("observe_and_review")
    expect(outcome.completed).toBe(false)
    expect(outcome.confidence).toBe("more_information")
  })

  it("ignores not-applicable answers when scoring", () => {
    const outcome = createIsaaOutcome({ 1: 0, 2: 0, 3: 0 })
    expect(outcome.totalScore).toBe(0)
    expect(outcome.maxScore).toBe(0)
  })

  it("bands a low percent score as not in ASD, with no urgent override", () => {
    const outcome = createIsaaOutcome({ 1: 1, 2: 1, 3: 1, 4: 1 })
    expect(outcome.percentScore).toBe(20)
    expect(outcome.band).toBe("not_in_asd")
    expect(outcome.recommendation).toBe("observe_and_review")
  })

  it("bands a mid percent score as borderline ASD", () => {
    const outcome = createIsaaOutcome({ 1: 2, 2: 2, 3: 2, 4: 2 })
    expect(outcome.percentScore).toBe(40)
    expect(outcome.band).toBe("borderline_asd")
    expect(outcome.recommendation).toBe("clinical_discussion")
  })

  it("bands a high percent score as traits of ASD even without a safety flag", () => {
    const outcome = createIsaaOutcome({ 1: 4, 2: 4, 3: 4, 4: 4 })
    expect(outcome.percentScore).toBe(80)
    expect(outcome.band).toBe("traits_of_asd")
    expect(outcome.recommendation).toBe("prompt_attention")
  })

  it("overrides a low score band to the urgent tier when a safety flag fires", () => {
    const outcome = createIsaaOutcome({ 15: 3, 1: 1 })
    expect(outcome.band).toBe("traits_of_asd")
    expect(outcome.recommendation).toBe("prompt_attention")
  })
})
