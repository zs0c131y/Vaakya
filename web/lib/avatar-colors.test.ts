import { describe, expect, it } from "vitest"
import { AVATAR_COLORS, avatarColorStyle, DEFAULT_AVATAR_COLOR, isAvatarColorId } from "./avatar-colors"

describe("isAvatarColorId", () => {
  it("accepts every id in the published palette", () => {
    for (const color of AVATAR_COLORS) {
      expect(isAvatarColorId(color.id)).toBe(true)
    }
  })

  it("rejects a color id that is not in the palette", () => {
    expect(isAvatarColorId("neon-hack")).toBe(false)
  })

  it("rejects non-string values without throwing", () => {
    expect(isAvatarColorId(undefined)).toBe(false)
    expect(isAvatarColorId(null)).toBe(false)
    expect(isAvatarColorId(42)).toBe(false)
    expect(isAvatarColorId({ id: "terra" })).toBe(false)
    expect(isAvatarColorId(["terra"])).toBe(false)
  })

  it("rejects an empty string", () => {
    expect(isAvatarColorId("")).toBe(false)
  })

  it("is case-sensitive", () => {
    expect(isAvatarColorId("Terra")).toBe(false)
    expect(isAvatarColorId("TERRA")).toBe(false)
  })
})

describe("avatarColorStyle", () => {
  it("returns the matching background and foreground colors for a known id", () => {
    const sage = AVATAR_COLORS.find((color) => color.id === "sage")!
    expect(avatarColorStyle("sage")).toEqual({ backgroundColor: sage.bg, color: sage.fg })
  })

  it("falls back to the default palette entry when given undefined", () => {
    const fallback = AVATAR_COLORS.find((color) => color.id === DEFAULT_AVATAR_COLOR)!
    expect(avatarColorStyle(undefined)).toEqual({ backgroundColor: fallback.bg, color: fallback.fg })
  })

  it("falls back to the default palette entry for an unrecognized id", () => {
    const fallback = AVATAR_COLORS.find((color) => color.id === DEFAULT_AVATAR_COLOR)!
    expect(avatarColorStyle("not-a-real-color")).toEqual({ backgroundColor: fallback.bg, color: fallback.fg })
  })

  it("never returns duplicate hex values across the palette", () => {
    const backgrounds = new Set(AVATAR_COLORS.map((color) => color.bg))
    const foregrounds = new Set(AVATAR_COLORS.map((color) => color.fg))
    expect(backgrounds.size).toBe(AVATAR_COLORS.length)
    expect(foregrounds.size).toBe(AVATAR_COLORS.length)
  })
})
