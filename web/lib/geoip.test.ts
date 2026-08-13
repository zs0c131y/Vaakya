import { afterEach, describe, expect, it, vi } from "vitest"
import { resolveIpLocation } from "./geoip"

function jsonResponse(body: unknown, ok = true) {
  return { ok, json: async () => body } as Response
}

describe("resolveIpLocation", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("returns undefined and never calls fetch for a missing IP", async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal("fetch", fetchSpy)
    expect(await resolveIpLocation(undefined)).toBeUndefined()
    expect(await resolveIpLocation("")).toBeUndefined()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it.each([
    "127.0.0.1",
    "::1",
    "10.0.0.5",
    "192.168.1.10",
    "172.16.0.1",
    "172.31.255.255",
    "fc00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
  ])("skips the lookup for private/loopback address %s", async (ip) => {
    const fetchSpy = vi.fn()
    vi.stubGlobal("fetch", fetchSpy)
    expect(await resolveIpLocation(ip)).toBeUndefined()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("does not treat a public address in the 172.32+ or 172.<16 range as private", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(jsonResponse({ city: "Testville" }))
    vi.stubGlobal("fetch", fetchSpy)
    expect(await resolveIpLocation("172.32.0.1")).toBe("Testville")
    expect(await resolveIpLocation("172.15.0.1")).toBe("Testville")
  })

  it("looks up a public IP and joins city, region, and country", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      jsonResponse({ city: "Bengaluru", region: "Karnataka", country_name: "India" }),
    )
    vi.stubGlobal("fetch", fetchSpy)

    const result = await resolveIpLocation("8.8.8.8")

    expect(result).toBe("Bengaluru, Karnataka, India")
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [url, options] = fetchSpy.mock.calls[0]
    expect(url).toBe("https://ipapi.co/8.8.8.8/json/")
    expect(options.headers).toEqual({ "User-Agent": "vaakya-app/1.0" })
    expect(options.signal).toBeInstanceOf(AbortSignal)
  })

  it("URL-encodes the IP address, including IPv6 colons", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(jsonResponse({ city: "Somewhere" }))
    vi.stubGlobal("fetch", fetchSpy)
    await resolveIpLocation("2001:db8::1")
    expect(fetchSpy.mock.calls[0][0]).toBe("https://ipapi.co/2001%3Adb8%3A%3A1/json/")
  })

  it("omits missing fields instead of producing empty segments", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(jsonResponse({ city: "Bengaluru", country_name: "India" }))
    vi.stubGlobal("fetch", fetchSpy)
    expect(await resolveIpLocation("8.8.8.8")).toBe("Bengaluru, India")
  })

  it("returns undefined when every location field is missing", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(jsonResponse({}))
    vi.stubGlobal("fetch", fetchSpy)
    expect(await resolveIpLocation("8.8.8.8")).toBeUndefined()
  })

  it("returns undefined when non-string field values are present", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(jsonResponse({ city: 12345, region: null }))
    vi.stubGlobal("fetch", fetchSpy)
    expect(await resolveIpLocation("8.8.8.8")).toBeUndefined()
  })

  it("returns undefined when the provider reports an error in the payload", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(jsonResponse({ error: true, reason: "invalid IP" }))
    vi.stubGlobal("fetch", fetchSpy)
    expect(await resolveIpLocation("8.8.8.8")).toBeUndefined()
  })

  it("returns undefined for a non-ok HTTP response", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(jsonResponse({ city: "Bengaluru" }, false))
    vi.stubGlobal("fetch", fetchSpy)
    expect(await resolveIpLocation("8.8.8.8")).toBeUndefined()
  })

  it("returns undefined when fetch rejects, such as on abort/timeout", async () => {
    const abortError = new DOMException("The operation was aborted.", "AbortError")
    const fetchSpy = vi.fn().mockRejectedValue(abortError)
    vi.stubGlobal("fetch", fetchSpy)
    await expect(resolveIpLocation("8.8.8.8")).resolves.toBeUndefined()
  })

  it("returns undefined when the response body is not valid JSON", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => {
        throw new SyntaxError("Unexpected token")
      },
    } as unknown as Response)
    vi.stubGlobal("fetch", fetchSpy)
    expect(await resolveIpLocation("8.8.8.8")).toBeUndefined()
  })
})
