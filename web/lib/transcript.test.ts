import { describe, expect, it } from "vitest"
import { createIsaaOutcome } from "./isaa"
import { formatTranscript } from "./transcript"

describe("formatTranscript", () => {
  it("includes questionnaire severity in an exported questionnaire report", () => {
    const answers = { 15: 3 as const, 29: 1 as const }
    const html = formatTranscript({
      title: "ISAA screening questionnaire",
      createdAt: new Date("2026-08-12T12:00:00.000Z"),
      messages: [
        { role: "ai", content: "Has your child lost words or speech they previously used?" },
        { role: "user", content: "Frequently" },
      ],
      isaa: { outcome: createIsaaOutcome(answers) },
    })

    expect(html).toContain("Questionnaire severity")
    expect(html).toContain("Urgent")
    expect(html).toContain("not a diagnosis or a clinician-assigned autism severity rating")
    expect(html).toContain("What can help at home")
    expect(html).toContain("When to speak with a professional")
    expect(html).toContain("When to repeat")
    expect(html).toContain("How to read the score")
    expect(html).toContain("Low Below 31%")
    expect(html).toContain("Questionnaire responses")
  })
})
