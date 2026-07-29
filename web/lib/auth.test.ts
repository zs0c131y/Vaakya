import { describe, expect, it } from "vitest"
import { hashPassword, verifyPassword } from "./auth"

describe("hashPassword / verifyPassword", () => {
  it("verifies a password against its own hash", () => {
    const stored = hashPassword("Str0ng!pass")
    expect(stored.startsWith("scrypt:")).toBe(true)
    expect(verifyPassword("Str0ng!pass", stored)).toBe(true)
  })

  it("produces a unique salt per hash", () => {
    expect(hashPassword("Str0ng!pass")).not.toBe(hashPassword("Str0ng!pass"))
  })

  it("rejects an incorrect password", () => {
    const stored = hashPassword("Str0ng!pass")
    expect(verifyPassword("Wr0ng!pass", stored)).toBe(false)
  })

  it("rejects malformed stored hashes", () => {
    expect(verifyPassword("Str0ng!pass", "not-a-hash")).toBe(false)
    expect(verifyPassword("Str0ng!pass", "bcrypt:deadbeef:deadbeef")).toBe(false)
    expect(verifyPassword("Str0ng!pass", "")).toBe(false)
  })

  it("rejects a tampered hash", () => {
    const [method, salt] = hashPassword("Str0ng!pass").split(":")
    const tampered = `${method}:${salt}:${"0".repeat(128)}`
    expect(verifyPassword("Str0ng!pass", tampered)).toBe(false)
  })
})
