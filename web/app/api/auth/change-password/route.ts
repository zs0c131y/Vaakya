import { hashPassword, requireCurrentUser, revokeUserSessions, verifyPassword, usersCollection } from "@/lib/auth"
import { validatePassword } from "@/lib/password"
import { logServerError } from "@/lib/logging"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const { user, session } = await requireCurrentUser({ allowPasswordChange: true })

  try {
    const { currentPassword = "", password = "" } = await req.json()
    if (!currentPassword) {
      return Response.json({ error: "Enter your current password and a new password." }, { status: 400 })
    }

    const passwordCheck = await validatePassword(String(password))
    if (!passwordCheck.ok) return Response.json({ error: passwordCheck.error }, { status: 400 })

    if (!verifyPassword(String(currentPassword), user.passwordHash)) {
      return Response.json({ error: "Current password is incorrect." }, { status: 401 })
    }

    await (await usersCollection()).updateOne(
      { _id: user._id },
      {
        $set: {
          passwordHash: hashPassword(String(password)),
          passwordChangeRecommended: false,
          passwordChangedAt: new Date(),
          updatedAt: new Date(),
        },
        $unset: { passwordChangeSkippedAt: "" },
      },
    )
    await revokeUserSessions(user._id, session.tokenHash)

    return Response.json({ ok: true, redirectTo: "/dashboard" })
  } catch (error) {
    logServerError("password_change_failed", error)
    return Response.json({ error: "Password could not be changed." }, { status: 500 })
  }
}
