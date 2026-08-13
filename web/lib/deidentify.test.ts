import { describe, expect, it } from "vitest"
import { createResearchView, deidentifyText } from "./deidentify"

describe("deidentifyText", () => {
  it("removes email addresses", () => {
    expect(deidentifyText("Reach me at caregiver@example.com please")).toBe("Reach me at [email removed] please")
  })

  it("removes phone numbers", () => {
    expect(deidentifyText("Call 9876543210 anytime")).toBe("Call [phone removed] anytime")
  })

  it("removes links", () => {
    expect(deidentifyText("See https://example.com/report for details")).toBe("See [link removed] for details")
  })

  it("removes names introduced with common phrases", () => {
    expect(deidentifyText("My name is Ananya Sharma")).toBe("My name is [name removed]")
    expect(deidentifyText("His name is Rohan")).toBe("His name is [name removed]")
  })

  it("leaves ordinary clinical text untouched", () => {
    const text = "He repeats phrases from TV and avoids eye contact."
    expect(deidentifyText(text)).toBe(text)
  })
})

describe("createResearchView", () => {
  it("replaces intake contact answers in messages", () => {
    const view = createResearchView({
      messages: [
        { id: "isaa-intake-question-name", role: "ai", content: "What is your name?" },
        { id: "isaa-intake-answer-name", role: "user", content: "Priya Nair" },
        { id: "isaa-intake-answer-email", role: "user", content: "priya@example.com" },
        { id: "isaa-intake-answer-phone", role: "user", content: "9876543210" },
        { id: "isaa-question-1", role: "ai", content: "Question 1: Does your child avoid eye contact?" },
      ],
    })

    expect(view.messages.map((message) => message.content)).toEqual([
      "What is your name?",
      "[name removed]",
      "[email removed]",
      "[phone removed]",
      "Question 1: Does your child avoid eye contact?",
    ])
  })

  it("strips contact details from questionnaire intake but keeps non-identifying context", () => {
    const view = createResearchView({
      messages: [],
      isaa: {
        intake: {
          relationship: "parent",
          name: "Priya Nair",
          email: "priya@example.com",
          phone: "9876543210",
          ageYears: 4,
          gender: "girl",
        },
      },
    })

    expect(view.isaa).toEqual({ intake: { relationship: "parent", ageYears: 4, gender: "girl" } })
  })

  it("preserves the questionnaire outcome and severity in the research view", () => {
    const view = createResearchView({
      messages: [],
      isaa: {
        intake: { name: "Priya Nair", ageYears: 4 },
        outcome: { recommendation: "prompt_attention", severityLevel: "high" },
      },
    })

    expect(view.isaa).toEqual({
      intake: { relationship: undefined, ageYears: 4, gender: undefined },
      outcome: { recommendation: "prompt_attention", severityLevel: "high" },
    })
  })

  it("gives the record a neutral title", () => {
    expect(createResearchView({ messages: [] }).title).toBe("Research record")
  })
})
