import "server-only"

import { createHash } from "node:crypto"

const MINIMUM_LENGTH = 8
const PASSWORDS_TO_REJECT = new Set([
  "12345678", "password", "password1", "password123", "qwerty123", "welcome1", "letmein1", "admin123",
  "administrator", "iloveyou", "abc12345", "123456789", "1234567890", "password!", "passw0rd", "football",
  "monkey123", "dragon123", "sunshine", "princess", "trustno1", "welcome123", "qwertyuiop", "1q2w3e4r",
])
const BREACH_CACHE_MS = 24 * 60 * 60 * 1000
const REQUEST_TIMEOUT_MS = 4_000

type BreachCacheEntry = { suffixes: Set<string>; expiresAt: number }

declare global {
  var vaakyaPasswordBreachCache: Map<string, BreachCacheEntry> | undefined
}

function breachCache() {
  global.vaakyaPasswordBreachCache ||= new Map<string, BreachCacheEntry>()
  return global.vaakyaPasswordBreachCache
}

export const passwordRequirements =
  "Use at least 8 characters, including an uppercase letter, a number, and a special character."

export function hasRequiredPasswordStructure(password: string) {
  return (
    password.length >= MINIMUM_LENGTH &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  )
}

async function breachedPassword(password: string) {
  const digest = createHash("sha1").update(password, "utf8").digest("hex").toUpperCase()
  const prefix = digest.slice(0, 5)
  const suffix = digest.slice(5)
  const now = Date.now()
  const cached = breachCache().get(prefix)
  if (cached && cached.expiresAt > now) return cached.suffixes.has(suffix)

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { "Add-Padding": "true" },
      cache: "no-store",
      signal: controller.signal,
    })
    if (!response.ok) throw new Error("Password safety check failed")
    const suffixes = new Set(
      (await response.text())
        .split(/\r?\n/)
        .map((line) => line.split(":", 1)[0]?.trim().toUpperCase())
        .filter(Boolean),
    )
    breachCache().set(prefix, { suffixes, expiresAt: now + BREACH_CACHE_MS })
    return suffixes.has(suffix)
  } finally {
    clearTimeout(timeout)
  }
}

export async function validatePassword(password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (PASSWORDS_TO_REJECT.has(password.toLowerCase())) {
    return { ok: false, error: "Choose a password that is not commonly used." }
  }
  if (!hasRequiredPasswordStructure(password)) return { ok: false, error: passwordRequirements }

  try {
    if (await breachedPassword(password)) return { ok: false, error: "Choose a password that has not appeared in known data breaches." }
  } catch {
    return { ok: false, error: "Password safety checks are temporarily unavailable. Please try again shortly." }
  }

  return { ok: true }
}
