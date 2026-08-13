import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import QuestionnaireResultExplanation from "@/components/QuestionnaireResultExplanation"
import { createIsaaOutcome } from "./isaa"

describe("QuestionnaireResultExplanation", () => {
  it("renders support, repeat guidance, score definitions, and accessible progress text", () => {
    const outcome = createIsaaOutcome({ 15: 3, 29: 1 })
    const html = renderToStaticMarkup(createElement(QuestionnaireResultExplanation, { outcome }))

    expect(html).toContain("What can help from here")
    expect(html).toContain("What you can do at home")
    expect(html).toContain("When to speak with a professional")
    expect(html).toContain("When to repeat the questionnaire")
    expect(html).toContain("How to read the score")
    expect(html).toContain("How each answer adds points")
    expect(html).toContain("Urgent regardless of the percentage")
    expect(html).toContain("aria-valuetext=")
  })
})
