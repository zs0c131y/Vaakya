import "server-only"

import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { ObjectId, type Collection, type WithId } from "mongodb"
import { getVaakyaDb } from "@/lib/mongodb"

export type UserRole = "clinician" | "researcher" | "admin"

export type ClinicianUser = {
  email: string
  name: string
  phone?: string
  role: UserRole
  passwordHash: string
  passwordChangeRecommended?: boolean
  passwordChangedAt?: Date
  passwordChangeSkippedAt?: Date
  active: boolean
  createdAt: Date
  updatedAt: Date
  lastLoginAt?: Date
}

export type AuthSession = {
  tokenHash: string
  userId?: ObjectId
  email: string
  role: UserRole | "sysa"
  kind: "user" | "sysa"
  expiresAt: Date
  createdAt: Date
}

export type PasswordResetToken = {
  tokenHash: string
  userId: ObjectId
  email: string
  expiresAt: Date
  createdAt: Date
  usedAt?: Date
}

const USER_SESSION_COOKIE = "vaakya_session"
const SYSA_SESSION_COOKIE = "vaakya_sysa"
const SESSION_DAYS = 7
const RESET_TOKEN_MINUTES = 60

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex")
  const hash = scryptSync(password, salt, 64).toString("hex")
  return `scrypt:${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string) {
  const [method, salt, expected] = stored.split(":")
  if (method !== "scrypt" || !salt || !expected) return false
  const actual = scryptSync(password, salt, 64)
  const expectedBuffer = Buffer.from(expected, "hex")
  return expectedBuffer.length === actual.length && timingSafeEqual(actual, expectedBuffer)
}

export async function usersCollection(): Promise<Collection<ClinicianUser>> {
  return (await getVaakyaDb()).collection<ClinicianUser>("users")
}

async function sessionsCollection(): Promise<Collection<AuthSession>> {
  return (await getVaakyaDb()).collection<AuthSession>("auth_sessions")
}

async function passwordResetTokensCollection(): Promise<Collection<PasswordResetToken>> {
  return (await getVaakyaDb()).collection<PasswordResetToken>("password_reset_tokens")
}

export async function createPasswordResetToken(userId: ObjectId, email: string) {
  const token = randomBytes(32).toString("base64url")
  const expiresAt = new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000)
  await (await passwordResetTokensCollection()).insertOne({
    tokenHash: hashToken(token),
    userId,
    email,
    expiresAt,
    createdAt: new Date(),
  })
  return token
}

export async function findPasswordResetToken(token: string) {
  if (!token) return null
  return (await passwordResetTokensCollection()).findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
    usedAt: { $exists: false },
  })
}

export async function consumePasswordResetToken(token: string, newPassword: string, profile?: { name?: string; email?: string }) {
  const now = new Date()
  const record = await (await passwordResetTokensCollection()).findOneAndUpdate(
    {
      tokenHash: hashToken(token),
      expiresAt: { $gt: now },
      usedAt: { $exists: false },
    },
    { $set: { usedAt: now } },
    { returnDocument: "after" },
  )
  if (!record) return { ok: false as const }

  const profileUpdate: Record<string, unknown> = {
    passwordHash: hashPassword(newPassword),
    updatedAt: now,
    passwordChangeRecommended: false,
  }
  if (profile?.name) profileUpdate.name = profile.name
  if (profile?.email) profileUpdate.email = profile.email

  await Promise.all([
    (await usersCollection()).updateOne({ _id: record.userId }, { $set: profileUpdate }),
    (await sessionsCollection()).deleteMany({ userId: record.userId }),
    (await getVaakyaDb())
      .collection("password_reset_requests")
      .updateMany({ email: record.email, status: "open" }, { $set: { status: "resolved", updatedAt: now } }),
  ])

  return { ok: true as const, email: record.email }
}

function sessionExpiry() {
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + SESSION_DAYS)
  return expiresAt
}

async function setSessionCookie(name: string, value: string, expires: Date) {
  const cookieStore = await cookies()
  cookieStore.set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  })
}

export async function createUserSession(user: WithId<ClinicianUser>) {
  const token = randomBytes(32).toString("base64url")
  const expiresAt = sessionExpiry()
  await (await sessionsCollection()).insertOne({
    tokenHash: hashToken(token),
    userId: user._id,
    email: user.email,
    role: user.role,
    kind: "user",
    expiresAt,
    createdAt: new Date(),
  })
  await setSessionCookie(USER_SESSION_COOKIE, token, expiresAt)
}

export async function createSysaSession(email: string) {
  const token = randomBytes(32).toString("base64url")
  const expiresAt = sessionExpiry()
  await (await sessionsCollection()).insertOne({
    tokenHash: hashToken(token),
    email,
    role: "sysa",
    kind: "sysa",
    expiresAt,
    createdAt: new Date(),
  })
  await setSessionCookie(SYSA_SESSION_COOKIE, token, expiresAt)
}

export async function getCurrentUser() {
  const token = (await cookies()).get(USER_SESSION_COOKIE)?.value
  if (!token) return null
  const session = await (await sessionsCollection()).findOne({
    tokenHash: hashToken(token),
    kind: "user",
    expiresAt: { $gt: new Date() },
  })
  if (!session?.userId) return null
  const user = await (await usersCollection()).findOne({ _id: session.userId, active: true })
  return user ? { user, session } : null
}

export async function requireCurrentUser(options?: { allowPasswordChange?: boolean }) {
  const auth = await getCurrentUser()
  if (!auth) redirect("/login")
  if (auth.user.passwordChangeRecommended && !options?.allowPasswordChange) redirect("/change-password")
  return auth
}

export async function revokeUserSessions(userId: ObjectId, exceptTokenHash?: string) {
  const filter: { userId: ObjectId; tokenHash?: { $ne: string } } = { userId }
  if (exceptTokenHash) filter.tokenHash = { $ne: exceptTokenHash }
  await (await sessionsCollection()).deleteMany(filter)
}

export async function getSysaSession() {
  const token = (await cookies()).get(SYSA_SESSION_COOKIE)?.value
  if (!token) return null
  return (await sessionsCollection()).findOne({
    tokenHash: hashToken(token),
    kind: "sysa",
    expiresAt: { $gt: new Date() },
  })
}

export async function isSysaAuthenticated() {
  return Boolean(await getSysaSession())
}

export async function clearAuthCookies() {
  const cookieStore = await cookies()
  const userToken = cookieStore.get(USER_SESSION_COOKIE)?.value
  const sysaToken = cookieStore.get(SYSA_SESSION_COOKIE)?.value
  const tokenHashes = [userToken, sysaToken].filter(Boolean).map((token) => hashToken(token!))
  if (tokenHashes.length) {
    await (await sessionsCollection()).deleteMany({ tokenHash: { $in: tokenHashes } })
  }
  cookieStore.delete(USER_SESSION_COOKIE)
  cookieStore.delete(SYSA_SESSION_COOKIE)
}

export function sysaCredentials() {
  return {
    email: process.env.SYSA_EMAIL || process.env.SYSADMIN_EMAIL || "",
    password: process.env.SYSA_PASSWORD || process.env.SYSADMIN_PASSWORD || "",
  }
}
