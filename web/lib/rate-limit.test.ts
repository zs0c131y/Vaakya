import { describe, expect, it } from "vitest"
import { clientIp, MemoryRateLimiter } from "@/lib/rate-limit"

describe("MemoryRateLimiter", () => {
  it("limits a key inside its window and resets it when the window expires", () => {
    const limiter = new MemoryRateLimiter()
    expect(limiter.check("client", 2, 1_000, 10_000).allowed).toBe(true)
    expect(limiter.check("client", 2, 1_000, 10_100).allowed).toBe(true)
    expect(limiter.check("client", 2, 1_000, 10_200)).toEqual({ allowed: false, retryAfterSeconds: 1 })
    expect(limiter.check("client", 2, 1_000, 11_000).allowed).toBe(true)
  })
})

describe("clientIp", () => {
  function requestWithHeaders(headers: Record<string, string>) {
    return new Request("http://localhost/api/test", { headers })
  }

  it("uses the first address in a comma-separated x-forwarded-for chain", () => {
    const request = requestWithHeaders({ "x-forwarded-for": "203.0.113.5, 70.41.3.18, 150.172.238.178" })
    expect(clientIp(request)).toBe("203.0.113.5")
  })

  it("trims whitespace around the first forwarded address", () => {
    const request = requestWithHeaders({ "x-forwarded-for": "  203.0.113.5  , 70.41.3.18" })
    expect(clientIp(request)).toBe("203.0.113.5")
  })

  it("falls back to x-real-ip when x-forwarded-for is absent", () => {
    const request = requestWithHeaders({ "x-real-ip": "203.0.113.9" })
    expect(clientIp(request)).toBe("203.0.113.9")
  })

  it("prefers x-forwarded-for over x-real-ip when both are present", () => {
    const request = requestWithHeaders({ "x-forwarded-for": "203.0.113.5", "x-real-ip": "203.0.113.9" })
    expect(clientIp(request)).toBe("203.0.113.5")
  })

  it("returns \"unknown\" when neither header is present", () => {
    expect(clientIp(requestWithHeaders({}))).toBe("unknown")
  })

  it("returns \"unknown\" for an empty x-forwarded-for header", () => {
    expect(clientIp(requestWithHeaders({ "x-forwarded-for": "" }))).toBe("unknown")
  })

  it("returns \"unknown\" when x-forwarded-for contains only whitespace", () => {
    expect(clientIp(requestWithHeaders({ "x-forwarded-for": "   " }))).toBe("unknown")
  })
})
