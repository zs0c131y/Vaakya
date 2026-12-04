import { describe, expect, it } from "vitest"
import { nextIsaaQuestionId, type IsaaAnswer } from "@/lib/isaa"
import { conversationFeatures, isaaFeatures } from "@/lib/classifier/features"
import { CONVERSATION_MODEL, ISAA_MODEL, predictConversation, predictIsaa, predictWithModel } from "@/lib/classifier/model"
import parityFixture from "@/lib/classifier/parity-fixture.json"

type Expected = { asd: number; referral: number; severity: number[] }
type IsaaCase = { answers: Record<string, number>; ageYears: number | null; features: (number | null)[]; expected: Expected }
type ConversationCase = { extraction: Parameters<typeof conversationFeatures>[0]; features: (number | null)[]; expected: Expected }

const fixture = parityFixture as unknown as {
  isaa: IsaaCase[]
  conversation: ConversationCase[]
  adaptive_flow: { responses: Record<string, number>; asked: number[] }[]
}

const toAnswers = (raw: Record<string, number>) =>
  Object.fromEntries(Object.entries(raw).map(([k, v]) => [Number(k), v as IsaaAnswer])) as Record<number, IsaaAnswer>
const fromFixture = (row: (number | null)[]) => row.map((v) => (v === null ? NaN : v))

function expectPrediction(actual: ReturnType<typeof predictIsaa>, expected: Expected) {
  expect(actual.autismProbability).toBeCloseTo(expected.asd, 9)
  expect(actual.referralProbability).toBeCloseTo(expected.referral, 9)
  Object.values(actual.severity).forEach((p, i) => expect(p).toBeCloseTo(expected.severity[i], 9))
}

describe("classifier parity with the Python training pipeline", () => {
  it("builds questionnaire features identically", () => {
    for (const c of fixture.isaa) {
      expect(isaaFeatures(toAnswers(c.answers), c.ageYears)).toEqual(fromFixture(c.features))
    }
  })

  it("scores questionnaire sessions identically", () => {
    for (const c of fixture.isaa) expectPrediction(predictIsaa(toAnswers(c.answers), c.ageYears), c.expected)
  })

  it("builds conversational features identically", () => {
    for (const c of fixture.conversation) {
      expect(conversationFeatures(c.extraction)).toEqual(fromFixture(c.features))
    }
  })

  it("scores conversational sessions identically", () => {
    for (const c of fixture.conversation) expectPrediction(predictConversation(c.extraction), c.expected)
  })
})

describe("adaptive questionnaire parity with the training simulator", () => {
  it("asks the same questions in the same order as the Python port", () => {
    for (const c of fixture.adaptive_flow) {
      const responses = toAnswers(c.responses)
      const answers: Record<number, IsaaAnswer> = {}
      const asked: number[] = []
      for (let next = nextIsaaQuestionId(answers); next !== null; next = nextIsaaQuestionId(answers)) {
        asked.push(next)
        answers[next] = responses[next]
      }
      expect(asked).toEqual(c.asked)
    }
  })
})

describe("classifier behaviour", () => {
  it("returns calibrated probabilities that sum to one for severity", () => {
    const prediction = predictIsaa({ 1: 5, 4: 5, 15: 1, 16: 5, 20: 5, 24: 4, 29: 1, 30: 4, 31: 4 })
    const total = Object.values(prediction.severity).reduce((a, b) => a + b, 0)
    expect(total).toBeCloseTo(1, 12)
    expect(prediction.autismProbability).toBeGreaterThan(0)
    expect(prediction.autismProbability).toBeLessThan(1)
  })

  it("rates a strongly elevated profile above a typical one", () => {
    const elevated = predictIsaa({ 1: 5, 2: 5, 4: 5, 15: 1, 16: 5, 20: 5, 23: 5, 24: 5, 25: 4, 29: 1, 30: 5, 31: 4, 32: 4 }, 4)
    const typical = predictIsaa({ 1: 1, 2: 1, 4: 1, 15: 1, 16: 1, 20: 1, 23: 1, 24: 1, 25: 1, 29: 1, 30: 1, 31: 1, 32: 1 }, 4)
    expect(elevated.autismProbability).toBeGreaterThan(typical.autismProbability)
    expect(elevated.flag).not.toBe("none")
    expect(typical.flag).toBe("none")
  })

  it("handles an empty session and a missing age without failing", () => {
    expect(() => predictIsaa({})).not.toThrow()
    expect(() => predictConversation({})).not.toThrow()
  })

  it("rejects a feature vector of the wrong length", () => {
    expect(() => predictWithModel(ISAA_MODEL, [1, 2, 3])).toThrow()
  })

  it("ships models whose feature lists match the feature builders", () => {
    expect(ISAA_MODEL.features).toHaveLength(isaaFeatures({}).length)
    expect(CONVERSATION_MODEL.features).toHaveLength(conversationFeatures({}).length)
  })
})
