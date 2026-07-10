import { hashPassword, requireCurrentUser, revokeUserSessions, verifyPassword, usersCollection } from "@/lib/auth"
import { validatePassword } from "@/lib/password"
import { logServerError } from "@/lib/logging"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const { user, session } = await requireCurrentUser({ allowPasswordChange: true })

  try {
    const { currentPassword = "", password = "", name, email } = await req.json()
    if (!currentPassword) {
      return Response.json({ error: "Enter your current password and a new password." }, { status: 400 })
    }

    const passwordCheck = await validatePassword(String(password))
    if (!passwordCheck.ok) return Response.json({ error: passwordCheck.error }, { status: 400 })

    if (!verifyPassword(String(currentPassword), user.passwordHash)) {
      return Response.json({ error: "Current password is incorrect." }, { status: 401 })
    }

    const profileUpdate: Record<string, unknown> = {}
    if (typeof name !== "undefined" || typeof email !== "undefined") {
      const cleanName = String(name || "").trim().replace(/\s+/g, " ")
      const normalizedEmail = String(email || "").trim().toLowerCase()
      if (cleanName.length < 2 || cleanName.length > 100) {
        return Response.json({ error: "Enter a name between 2 and 100 characters." }, { status: 400 })
      }
      if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
        return Response.json({ error: "Enter a valid email address." }, { status: 400 })
      }
      const emailOwner = await (await usersCollection()).findOne({ email: normalizedEmail, _id: { $ne: user._id } }, { projection: { _id: 1 } })
      if (emailOwner) return Response.json({ error: "That email address is already associated with another account." }, { status: 409 })
      profileUpdate.name = cleanName
      profileUpdate.email = normalizedEmail
    }

    await (await usersCollection()).updateOne(
      { _id: user._id },
      {
        $set: {
          passwordHash: hashPassword(String(password)),
          passwordChangeRecommended: false,
          passwordChangedAt: new Date(),
          updatedAt: new Date(),
          ...profileUpdate,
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
