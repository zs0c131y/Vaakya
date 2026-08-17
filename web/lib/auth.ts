import "server-only"

import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { ObjectId, type Collection, type WithId } from "mongodb"
import { getVaakyaDb } from "@/lib/mongodb"
import { resolveIpLocation } from "@/lib/geoip"
import { clientIp } from "@/lib/rate-limit"
import { isAvatarColorId } from "@/lib/avatar-colors"

export type UserRole = "clinician" | "admin"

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
  // Defaults to true when absent. Set to false to let an account review
  // cases without being able to save a clinical label — used for test/demo
  // accounts that should behave like a reviewer without labeling authority.
  canLabel?: boolean
  createdAt: Date
  updatedAt: Date
  lastLoginAt?: Date
  avatarColor?: string
}

export type AuthSession = {
  tokenHash: string
  userId?: ObjectId
  email: string
  role: UserRole | "sysa"
  kind: "user" | "sysa"
  expiresAt: Date
  createdAt: Date
  userAgent?: string
  ip?: string
  location?: string
}

export type SessionSummary = {
  id: string
  createdAt: Date
  expiresAt: Date
  userAgent?: string
  ip?: string
  location?: string
  current: boolean
}

function requestMeta(req?: Request) {
  if (!req) return {}
  const userAgent = req.headers.get("user-agent") || undefined
  const ip = clientIp(req)
  return { userAgent, ip: ip === "unknown" ? undefined : ip }
}

export type PasswordResetToken = {
  tokenHash: string
  userId: ObjectId
  email: string
  expiresAt: Date
  createdAt: Date
  usedAt?: Date
}

export type SystemAdminAccount = {
  name: string
  email: string
  phone?: string
  passwordHash?: string
  updatedAt: Date
  createdAt: Date
  promotedBy?: string
  avatarColor?: string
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

async function systemAdminAccountsCollection(): Promise<Collection<SystemAdminAccount>> {
  return (await getVaakyaDb()).collection<SystemAdminAccount>("system_admin_accounts")
}

export async function grantSuperAdminAccess(user: WithId<ClinicianUser>, promotedBy: string) {
  if (user.role !== "admin" || !user.active) throw new Error("Only active workspace administrators can be escalated.")
  const accounts = await systemAdminAccountsCollection()
  const existing = await accounts.findOne({ email: user.email })
  if (existing?.promotedBy && existing.promotedBy !== promotedBy) throw new Error("This super-admin is protected by its original promoter.")
  const now = new Date()
  await accounts.updateOne(
    { email: user.email },
    { $set: { name: user.name, email: user.email, phone: user.phone || "", passwordHash: user.passwordHash, promotedBy, updatedAt: now }, $setOnInsert: { createdAt: now } },
    { upsert: true },
  )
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

export async function createUserSession(user: WithId<ClinicianUser>, req?: Request) {
  const token = randomBytes(32).toString("base64url")
  const expiresAt = sessionExpiry()
  const meta = requestMeta(req)
  await (await sessionsCollection()).insertOne({
    tokenHash: hashToken(token),
    userId: user._id,
    email: user.email,
    role: user.role,
    kind: "user",
    expiresAt,
    createdAt: new Date(),
    ...meta,
    location: await resolveIpLocation(meta.ip),
  })
  await setSessionCookie(USER_SESSION_COOKIE, token, expiresAt)
}

export async function createSysaSession(email: string, req?: Request) {
  const token = randomBytes(32).toString("base64url")
  const expiresAt = sessionExpiry()
  const meta = requestMeta(req)
  await (await sessionsCollection()).insertOne({
    tokenHash: hashToken(token),
    email,
    role: "sysa",
    kind: "sysa",
    expiresAt,
    createdAt: new Date(),
    ...meta,
    location: await resolveIpLocation(meta.ip),
  })
  await setSessionCookie(SYSA_SESSION_COOKIE, token, expiresAt)
}

export async function authenticateSysa(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase()
  const accounts = await systemAdminAccountsCollection()
  const managedAccount = await accounts.findOne({ email: normalizedEmail })
  if (managedAccount?.passwordHash) return verifyPassword(password, managedAccount.passwordHash)

  const configured = sysaCredentials()
  return Boolean(
    configured.email &&
      configured.password &&
      normalizedEmail === configured.email.trim().toLowerCase() &&
      password === configured.password,
  )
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

export async function listUserSessions(userId: ObjectId, currentTokenHash: string): Promise<SessionSummary[]> {
  const sessions = await (await sessionsCollection())
    .find({ userId, kind: "user", expiresAt: { $gt: new Date() } })
    .sort({ createdAt: -1 })
    .toArray()
  return sessions.map((session) => ({
    id: session._id.toString(),
    createdAt: session.createdAt,
    expiresAt: session.expiresAt,
    userAgent: session.userAgent,
    ip: session.ip,
    location: session.location,
    current: session.tokenHash === currentTokenHash,
  }))
}

export async function revokeUserSession(userId: ObjectId, sessionId: string, currentTokenHash: string) {
  if (!ObjectId.isValid(sessionId)) throw new Error("Invalid session.")
  const session = await (await sessionsCollection()).findOne({ _id: new ObjectId(sessionId), userId, kind: "user" })
  if (!session) throw new Error("Session not found.")
  if (session.tokenHash === currentTokenHash) throw new Error("Cannot end the current session this way.")
  await (await sessionsCollection()).deleteOne({ _id: session._id })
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

export async function revokeOtherSysaSessions(session: WithId<AuthSession>) {
  await (await sessionsCollection()).deleteMany({ kind: "sysa", tokenHash: { $ne: session.tokenHash } })
}

export async function listSysaSessions(currentTokenHash: string): Promise<SessionSummary[]> {
  const sessions = await (await sessionsCollection())
    .find({ kind: "sysa", expiresAt: { $gt: new Date() } })
    .sort({ createdAt: -1 })
    .toArray()
  return sessions.map((session) => ({
    id: session._id.toString(),
    createdAt: session.createdAt,
    expiresAt: session.expiresAt,
    userAgent: session.userAgent,
    ip: session.ip,
    location: session.location,
    current: session.tokenHash === currentTokenHash,
  }))
}

export async function revokeSysaSession(sessionId: string, currentTokenHash: string) {
  if (!ObjectId.isValid(sessionId)) throw new Error("Invalid session.")
  const session = await (await sessionsCollection()).findOne({ _id: new ObjectId(sessionId), kind: "sysa" })
  if (!session) throw new Error("Session not found.")
  if (session.tokenHash === currentTokenHash) throw new Error("Cannot end the current session this way.")
  await (await sessionsCollection()).deleteOne({ _id: session._id })
}

export async function getSysaAccount(session: WithId<AuthSession>) {
  const account = await (await systemAdminAccountsCollection()).findOne({ email: session.email })
  return account
    ? { name: account.name, email: account.email, phone: account.phone || "", avatarColor: account.avatarColor }
    : { name: "System administrator", email: session.email, phone: "", avatarColor: undefined }
}

export async function updateSysaAccount(
  session: WithId<AuthSession>,
  input: { name: string; email: string; phone: string; currentPassword?: string; password?: string; avatarColor?: string },
) {
  const name = input.name.trim().replace(/\s+/g, " ")
  const email = input.email.trim().toLowerCase()
  const phone = input.phone.trim()
  if (name.length < 2 || name.length > 100) throw new Error("Enter a name between 2 and 100 characters.")
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Enter a valid email address.")
  if (phone.length > 40 || (phone && !/^[0-9+().\-\s]+$/.test(phone))) throw new Error("Enter a valid phone number.")
  if (input.avatarColor && !isAvatarColorId(input.avatarColor)) throw new Error("Choose a valid avatar color.")
  const accounts = await systemAdminAccountsCollection()
  const existing = await accounts.findOne({ email: session.email })
  const configured = sysaCredentials()
  const credentialsChanging = email !== session.email || Boolean(input.password)
  if (credentialsChanging) {
    if (!input.currentPassword) throw new Error("Enter your current password to change sign-in credentials.")
    const currentPasswordIsValid = existing?.passwordHash
      ? verifyPassword(input.currentPassword, existing.passwordHash)
      : session.email === configured.email.trim().toLowerCase() && input.currentPassword === configured.password
    if (!currentPasswordIsValid) throw new Error("Current password is incorrect.")
  }

  const other = await accounts.findOne({ email, _id: { $ne: existing?._id } }, { projection: { _id: 1 } })
  if (other) throw new Error("That email address is already associated with another system administrator.")

  if (input.password) {
    const { validatePassword } = await import("@/lib/password")
    const passwordCheck = await validatePassword(input.password)
    if (!passwordCheck.ok) throw new Error(passwordCheck.error)
  }

  const now = new Date()
  await accounts.createIndex({ email: 1 }, { unique: true })
  const accountUpdate: Record<string, unknown> = { name, email, phone, updatedAt: now }
  if (credentialsChanging) accountUpdate.passwordHash = hashPassword(input.password || input.currentPassword!)
  if (input.avatarColor) accountUpdate.avatarColor = input.avatarColor
  await accounts.updateOne(
    { email: session.email },
    { $set: accountUpdate, $setOnInsert: { createdAt: now } },
    { upsert: true },
  )
  await (await sessionsCollection()).updateOne({ _id: session._id }, { $set: { email } })
  if (credentialsChanging) await (await sessionsCollection()).deleteMany({ kind: "sysa", tokenHash: { $ne: session.tokenHash } })
  return { name, email, phone, avatarColor: input.avatarColor || existing?.avatarColor }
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
