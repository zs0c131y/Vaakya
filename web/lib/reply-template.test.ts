import { describe, expect, it } from "vitest"

import { findReplyBlank, hasReplyBlank, normalizeReplyBlanks } from "./reply-template"

describe("normalizeReplyBlanks", () => {
  it("collapses long underscore runs into a single blank", () => {
    expect(normalizeReplyBlanks("My child is _____ years old.")).toBe("My child is ___ years old.")
  })

  it("turns bracketed placeholders into blanks", () => {
    expect(normalizeReplyBlanks("It started about [how long] ago.")).toBe("It started about ___ ago.")
  })

  it("keeps a trailing ellipsis, which is ordinary punctuation", () => {
    expect(normalizeReplyBlanks("I'm not sure...")).toBe("I'm not sure...")
  })

  it("leaves complete replies untouched", () => {
    expect(normalizeReplyBlanks("Rarely, he doesn't turn around.")).toBe("Rarely, he doesn't turn around.")
    expect(hasReplyBlank("Rarely, he doesn't turn around.")).toBe(false)
  })
})

describe("findReplyBlank", () => {
  const text = "She is ___ years old and started ___ ago."

  it("finds the first blank", () => {
    expect(findReplyBlank(text)).toEqual({ start: 7, end: 10 })
  })

  it("finds the next blank after the cursor and wraps around", () => {
    expect(findReplyBlank(text, 10)).toEqual({ start: 33, end: 36 })
    expect(findReplyBlank(text, 36)).toEqual({ start: 7, end: 10 })
  })

  it("returns null when every blank is filled", () => {
    expect(findReplyBlank("She is 3 years old.")).toBeNull()
  })
})
