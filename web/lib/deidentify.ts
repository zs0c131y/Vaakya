const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi
const PHONE_PATTERN = /(?:\+?\d[\s-]?){9,14}\d/g
const URL_PATTERN = /\bhttps?:\/\/\S+/gi
const HANDLE_PATTERN = /(^|\s)@[a-z0-9_][a-z0-9_.-]{2,}/gi

const NAME_PATTERNS = [
  /\b(my name is|i am|i'm|this is)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\b/g,
  /\b(child'?s name is|his name is|her name is|their name is)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\b/g,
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
