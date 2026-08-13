import { describe, expect, it } from "vitest"
import { MemoryRateLimiter } from "@/lib/rate-limit"

describe("MemoryRateLimiter", () => {
  it("limits a key inside its window and resets it when the window expires", () => {
    const limiter = new MemoryRateLimiter()
    expect(limiter.check("client", 2, 1_000, 10_000).allowed).toBe(true)
    expect(limiter.check("client", 2, 1_000, 10_100).allowed).toBe(true)
    expect(limiter.check("client", 2, 1_000, 10_200)).toEqual({ allowed: false, retryAfterSeconds: 1 })
    expect(limiter.check("client", 2, 1_000, 11_000).allowed).toBe(true)
  })
})
