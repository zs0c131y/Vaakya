// Suggested replies can contain blanks ("___") for details only the caregiver
// knows, such as the child's age. A reply with a blank is placed in the
// message box for the caregiver to complete instead of being sent as-is.

export const REPLY_BLANK = "___"

/** Collapses the blank styles a model may produce ("____", "[age]") into a single "___" marker. */
export function normalizeReplyBlanks(text: string) {
  return text
    .replace(/_{2,}/g, REPLY_BLANK)
    .replace(/\[[^\]\n]{1,24}\]/g, REPLY_BLANK)
    .trim()
}

export function hasReplyBlank(text: string) {
  return text.includes(REPLY_BLANK)
}

/** Finds the next blank at or after `from`, wrapping to the start of the text. */
export function findReplyBlank(text: string, from = 0): { start: number; end: number } | null {
  let start = text.indexOf(REPLY_BLANK, Math.max(0, from))
  if (start === -1) start = text.indexOf(REPLY_BLANK)
  if (start === -1) return null
  return { start, end: start + REPLY_BLANK.length }
}
