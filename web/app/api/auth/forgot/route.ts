import { createPasswordResetToken, usersCollection } from "@/lib/auth"
import { passwordResetLinkEmail, sendMail } from "@/lib/mail"
import { getVaakyaDb } from "@/lib/mongodb"
import { appOrigin } from "@/lib/url"
import { enforceClinicalPilotRateLimit } from "@/lib/rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const limited = enforceClinicalPilotRateLimit(req, "forgot-password", 3, 15 * 60_000)
  if (limited) return limited
  try {
    const { email = "" } = await req.json()
    const normalizedEmail = String(email).trim().toLowerCase()
    if (!normalizedEmail) {
      return Response.json({ error: "Email is required." }, { status: 400 })
    }

    const user = await (await usersCollection()).findOne({ email: normalizedEmail, active: true })
    if (user) {
      await (await getVaakyaDb()).collection("password_reset_requests").insertOne({
        userId: user._id,
        email: normalizedEmail,
        status: "open",
        createdAt: new Date(),
      })

      const token = await createPasswordResetToken(user._id, normalizedEmail)
      const resetUrl = `${appOrigin(req)}/reset-password?token=${token}`
      const { text, html } = passwordResetLinkEmail({ name: user.name, resetUrl })
      await sendMail({ to: normalizedEmail, subject: "Vaakya: reset your password", text, html })
    }

    return Response.json({
      ok: true,
      message: "If that account exists, we've emailed you a link to set a new password.",
    })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "forgot_password_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "Password reset is temporarily unavailable." }, { status: 500 })
  }
}
