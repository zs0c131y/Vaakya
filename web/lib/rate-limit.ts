import "server-only"

type Entry = { count: number; resetAt: number }

export type RateLimitResult = {
  allowed: boolean
  retryAfterSeconds: number
}

/**
 * A bounded, single-instance limiter for the clinical pilot. The interface is
 * intentionally isolated so a distributed store can replace this provider
 * before an unrestricted public deployment.
 */
export class MemoryRateLimiter {
  private readonly entries = new Map<string, Entry>()

  check(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
    for (const [entryKey, entry] of this.entries) {
      if (entry.resetAt <= now) this.entries.delete(entryKey)
    }

    const entry = this.entries.get(key)
    if (!entry || entry.resetAt <= now) {
      this.entries.set(key, { count: 1, resetAt: now + windowMs })
      return { allowed: true, retryAfterSeconds: Math.ceil(windowMs / 1000) }
    }
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
    if (entry.count >= limit) return { allowed: false, retryAfterSeconds }
    entry.count += 1
    return { allowed: true, retryAfterSeconds }
  }
}

export const clinicalPilotRateLimiter = new MemoryRateLimiter()

export function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) return forwarded.split(",")[0].trim() || "unknown"
  return request.headers.get("x-real-ip") || "unknown"
}

export function enforceClinicalPilotRateLimit(request: Request, scope: string, limit: number, windowMs = 60_000) {
  const result = clinicalPilotRateLimiter.check(`${scope}:${clientIp(request)}`, limit, windowMs)
  if (result.allowed) return null
  return Response.json(
    { error: "Too many requests. Please wait before trying again." },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
  )
}
