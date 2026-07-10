import "server-only"

import { createHash, randomBytes } from "node:crypto"
import { cookies } from "next/headers"

const ANONYMOUS_OWNER_COOKIE = "vaakya_anon"
const ANONYMOUS_OWNER_DAYS = 180

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

function expiresAt() {
  const expires = new Date()
  expires.setDate(expires.getDate() + ANONYMOUS_OWNER_DAYS)
  return expires
}

function isValidOwnerToken(token: string) {
  return /^[A-Za-z0-9_-]{32,128}$/.test(token)
}

export async function getAnonymousOwner() {
  const cookieStore = await cookies()
  const existing = cookieStore.get(ANONYMOUS_OWNER_COOKIE)?.value || ""
  const token = isValidOwnerToken(existing) ? existing : randomBytes(32).toString("base64url")

  if (token !== existing) {
    cookieStore.set(ANONYMOUS_OWNER_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: expiresAt(),
    })
  }

  return { ownerSessionHash: hashToken(token) }
}

