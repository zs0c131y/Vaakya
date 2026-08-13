import "server-only"

const PRIVATE_IP_PATTERN = /^(::1|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::ffff:127\.|fc00:|fe80:)/i
const LOOKUP_TIMEOUT_MS = 2000

function isPrivateIp(ip: string) {
  return !ip || PRIVATE_IP_PATTERN.test(ip)
}

export async function resolveIpLocation(ip?: string): Promise<string | undefined> {
  if (!ip || isPrivateIp(ip)) return undefined

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS)
  try {
    const res = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
      signal: controller.signal,
      headers: { "User-Agent": "vaakya-app/1.0" },
    })
    if (!res.ok) return undefined
    const data = await res.json()
    if (data?.error) return undefined
    const parts = [data.city, data.region, data.country_name].filter((part) => typeof part === "string" && part.trim())
    return parts.length ? parts.join(", ") : undefined
  } catch {
    return undefined
  } finally {
    clearTimeout(timeout)
  }
}
