const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi
const PHONE_PATTERN = /(?:\+?\d[\s-]?){9,14}\d/g
const URL_PATTERN = /\bhttps?:\/\/\S+/gi
const HANDLE_PATTERN = /(^|\s)@[a-z0-9_][a-z0-9_.-]{2,}/gi

const NAME_PATTERNS = [
  /\b(my name is|i am|i'm|this is)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\b/gi,
  /\b(child'?s name is|his name is|her name is|their name is)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\b/gi,
]

export function deidentifyText(value: unknown) {
  let text = String(value || "")
  text = text.replace(EMAIL_PATTERN, "[email removed]")
  text = text.replace(PHONE_PATTERN, "[phone removed]")
  text = text.replace(URL_PATTERN, "[link removed]")
  text = text.replace(HANDLE_PATTERN, "$1[handle removed]")
  NAME_PATTERNS.forEach((pattern) => {
    text = text.replace(pattern, (_match, prefix) => `${prefix} [name removed]`)
  })
  return text
}

export function deidentifiedSessionTitle(index?: number) {
  return `Research record${typeof index === "number" ? ` ${index + 1}` : ""}`
}

export function deidentifyValue<T>(value: T): T {
  if (typeof value === "string") return deidentifyText(value) as T
  if (Array.isArray(value)) return value.map((item) => deidentifyValue(item)) as T
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, deidentifyValue(item)])) as T
  }
  return value
}

type ResearchMessage = { id?: string; role: string; content: string; screening?: unknown; status?: string; type?: string }

export function createResearchView(input: { messages: ResearchMessage[]; isaa?: unknown }) {
  const isaa = deidentifyValue(input.isaa)
  if (isaa && typeof isaa === "object" && "intake" in isaa) {
    const record = isaa as Record<string, unknown>
    const intake = record.intake && typeof record.intake === "object" ? record.intake as Record<string, unknown> : {}
    record.intake = { relationship: intake.relationship, ageYears: intake.ageYears, gender: intake.gender }
  }
  return {
    title: deidentifiedSessionTitle(),
    messages: input.messages.map((message) => ({
      ...message,
      content: message.id?.startsWith("isaa-intake-answer-name")
        ? "[name removed]"
        : message.id?.startsWith("isaa-intake-answer-email")
          ? "[email removed]"
          : message.id?.startsWith("isaa-intake-answer-phone")
            ? "[phone removed]"
            : deidentifyText(message.content),
      screening: deidentifyValue(message.screening),
    })),
    isaa,
  }
}
