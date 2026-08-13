import { createUserSession, usersCollection, verifyPassword } from "@/lib/auth"
import { enforceClinicalPilotRateLimit } from "@/lib/rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const limited = enforceClinicalPilotRateLimit(req, "user-login", 5)
  if (limited) return limited
  try {
    const { email = "", password = "" } = await req.json()
    const normalizedEmail = String(email).trim().toLowerCase()
    if (!normalizedEmail || !password) {
      return Response.json({ error: "Email and password are required." }, { status: 400 })
    }

    const users = await usersCollection()
    const user = await users.findOne({ email: normalizedEmail })
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      return Response.json({ error: "Invalid email or password." }, { status: 401 })
    }

    if (!user.active) {
      return Response.json(
        { error: "Your access is currently paused. Please contact your administrator to restore access." },
        { status: 403 },
      )
    }

    const now = new Date()
    users
      .updateOne({ _id: user._id }, { $set: { lastLoginAt: now, updatedAt: now } })
      .catch((error) => console.error(JSON.stringify({ level: "error", event: "last_sign_in_update_failed", errorName: error instanceof Error ? error.name : "UnknownError" })))
    await createUserSession(user, req)
    return Response.json({
      ok: true,
      redirectTo: user.passwordChangeRecommended ? "/change-password" : "/dashboard",
      passwordChangeRecommended: Boolean(user.passwordChangeRecommended),
    })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "login_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "Login is temporarily unavailable." }, { status: 500 })
  }
}
