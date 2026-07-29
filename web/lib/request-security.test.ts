import { describe, expect, it } from "vitest"
import { isSameOriginRequest } from "./request-security"

const APP_URL = "https://vaakya.example/api/consent"

function requestWith(headers: Record<string, string>) {
  return new Request(APP_URL, { method: "POST", headers })
}

describe("isSameOriginRequest", () => {
  it("allows requests whose Origin matches the request URL", () => {
    expect(isSameOriginRequest(requestWith({ origin: "https://vaakya.example" }))).toBe(true)
  })

  it("rejects requests from a different origin", () => {
    expect(
      isSameOriginRequest(requestWith({ origin: "https://evil.example", "x-forwarded-host": "vaakya.example" })),
    ).toBe(false)
  })

  it("allows requests with no Origin when Fetch Metadata marks them same-origin", () => {
    expect(isSameOriginRequest(requestWith({ "sec-fetch-site": "same-origin" }))).toBe(true)
  })

  it("rejects requests with no Origin when Fetch Metadata marks them cross-site", () => {
    expect(isSameOriginRequest(requestWith({ "sec-fetch-site": "cross-site" }))).toBe(false)
  })

  it("rejects requests with no Origin and no Fetch Metadata", () => {
    expect(isSameOriginRequest(requestWith({}))).toBe(false)
  })

  it("allows an origin matching the forwarded host behind a proxy", () => {
    const proxied = new Request("http://localhost:3000/api/consent", {
      method: "POST",
      headers: { origin: "https://vaakya.example", "x-forwarded-host": "vaakya.example" },
    })
    expect(isSameOriginRequest(proxied)).toBe(true)
  })

  it("rejects malformed Origin headers", () => {
    expect(isSameOriginRequest(requestWith({ origin: "not a url" }))).toBe(false)
  })
})
