import { createHash } from "node:crypto"
import { afterEach, describe, expect, it, vi } from "vitest"
import { hasRequiredPasswordStructure, validatePassword } from "./password"

function pwnedListResponse(passwords: string[]) {
  const lines = passwords.map((password) => {
    const suffix = createHash("sha1").update(password, "utf8").digest("hex").toUpperCase().slice(5)
    return `${suffix}:4`
  })
  return new Response(lines.join("\r\n"), { status: 200 })
}

describe("hasRequiredPasswordStructure", () => {
  it("accepts a password meeting every requirement", () => {
    expect(hasRequiredPasswordStructure("Str0ng!pass")).toBe(true)
  })

  it("rejects passwords shorter than 8 characters", () => {
    expect(hasRequiredPasswordStructure("S1!abcd")).toBe(false)
  })

  it("rejects passwords missing an uppercase letter, number, or special character", () => {
    expect(hasRequiredPasswordStructure("str0ng!pass")).toBe(false)
    expect(hasRequiredPasswordStructure("Strong!pass")).toBe(false)
    expect(hasRequiredPasswordStructure("Str0ngpass")).toBe(false)
  })
})

describe("validatePassword", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("rejects structurally invalid passwords without calling the breach service", async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal("fetch", fetchSpy)

    const result = await validatePassword("weak")

    expect(result.ok).toBe(false)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("rejects commonly used passwords without calling the breach service", async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal("fetch", fetchSpy)

    const result = await validatePassword("Password!")

    expect(result).toEqual({ ok: false, error: "Choose a password that is not commonly used." })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("accepts a strong password that is not in the breach corpus", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(pwnedListResponse(["S0me0ther!pass"])))

    const result = await validatePassword("Str0ng!pass")

    expect(result).toEqual({ ok: true })
  })

  it("rejects a password found in the breach corpus", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(pwnedListResponse(["Un1que!looking"])))

    const result = await validatePassword("Un1que!looking")

    expect(result).toEqual({ ok: false, error: "Choose a password that has not appeared in known data breaches." })
  })

  it("fails closed when the breach service is unavailable", async () => {
    // Use a password whose hash prefix has not been cached by earlier tests.
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")))

    const result = await validatePassword("An0ther#pass9")

    expect(result).toEqual({ ok: false, error: "Password safety checks are temporarily unavailable. Please try again shortly." })
  })
})
