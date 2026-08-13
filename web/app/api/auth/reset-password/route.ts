import { consumePasswordResetToken, findPasswordResetToken, usersCollection } from "@/lib/auth"
import { validatePassword } from "@/lib/password"
import { logServerError } from "@/lib/logging"
import { enforceClinicalPilotRateLimit } from "@/lib/rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  try {
    const token = new URL(req.url).searchParams.get("token") || ""
    const record = await findPasswordResetToken(token)
    const user = record ? await (await usersCollection()).findOne({ _id: record.userId }, { projection: { name: 1, email: 1 } }) : null
    return Response.json({ valid: Boolean(record && user), profile: user ? { name: user.name, email: user.email } : null })
  } catch (error) {
    logServerError("reset_token_check_failed", error)
    return Response.json({ valid: false }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const limited = enforceClinicalPilotRateLimit(req, "password-reset", 5, 15 * 60_000)
  if (limited) return limited
  try {
    const { token = "", password = "", name = "", email = "" } = await req.json()
    if (!token) {
      return Response.json({ error: "A reset link and a new password are required." }, { status: 400 })
    }
    const passwordCheck = await validatePassword(String(password))
    if (!passwordCheck.ok) return Response.json({ error: passwordCheck.error }, { status: 400 })
    const cleanName = String(name).trim().replace(/\s+/g, " ")
    const normalizedEmail = String(email).trim().toLowerCase()
    if (cleanName.length < 2 || cleanName.length > 100) return Response.json({ error: "Enter a name between 2 and 100 characters." }, { status: 400 })
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) return Response.json({ error: "Enter a valid email address." }, { status: 400 })
    const record = await findPasswordResetToken(String(token))
    if (!record) return Response.json({ error: "This reset link is invalid or has expired." }, { status: 400 })
    const emailOwner = await (await usersCollection()).findOne({ email: normalizedEmail, _id: { $ne: record.userId } }, { projection: { _id: 1 } })
    if (emailOwner) return Response.json({ error: "That email address is already associated with another account." }, { status: 409 })

    const result = await consumePasswordResetToken(token, String(password), { name: cleanName, email: normalizedEmail })
    if (!result.ok) {
      return Response.json({ error: "This reset link is invalid or has expired." }, { status: 400 })
    }

    return Response.json({ ok: true })
  } catch (error) {
    logServerError("password_reset_failed", error)
    return Response.json({ error: "Password reset is temporarily unavailable." }, { status: 500 })
  }
}
