import { ObjectId, type WithId } from "mongodb"
import { hashPassword, isSysaAuthenticated, revokeUserSessions, type ClinicianUser, type UserRole, usersCollection } from "@/lib/auth"
import { passwordResetEmail, sendMail } from "@/lib/mail"
import { getVaakyaDb } from "@/lib/mongodb"
import { validatePassword } from "@/lib/password"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const roles: UserRole[] = ["clinician", "researcher", "admin"]

function serializeUser(user: WithId<ClinicianUser> | null) {
  if (!user) return null
  const { passwordHash: _passwordHash, ...safeUser } = user
  void _passwordHash
  return { ...safeUser, _id: user._id.toString() }
}

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function PATCH(req: Request, context: RouteContext) {
  if (!(await isSysaAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 })

  try {
    const { id } = await context.params
    if (!ObjectId.isValid(id)) return Response.json({ error: "Invalid user id." }, { status: 400 })
    const body = await req.json()
    const update: Record<string, unknown> = { updatedAt: new Date() }

    if (typeof body.name === "string") update.name = body.name.trim()
    if (typeof body.active === "boolean") update.active = body.active
    if (roles.includes(body.role)) update.role = body.role

    const hasPassword = typeof body.password === "string" && body.password.length > 0
    if (hasPassword) {
      const passwordCheck = await validatePassword(body.password)
      if (!passwordCheck.ok) return Response.json({ error: passwordCheck.error }, { status: 400 })
    }
    const isPasswordReset = hasPassword
    if (isPasswordReset) {
      update.passwordHash = hashPassword(body.password)
      update.passwordChangeRecommended = true
      update.passwordChangeSkippedAt = null
    }

    const objectId = new ObjectId(id)
    const users = await usersCollection()
    const result = await users.updateOne({ _id: objectId }, { $set: update })
    if (result.matchedCount === 0) return Response.json({ error: "User not found." }, { status: 404 })

    const user = await users.findOne({ _id: objectId })

    if (isPasswordReset) {
      if (user) {
        await (await getVaakyaDb())
          .collection("password_reset_requests")
          .updateMany({ email: user.email, status: "open" }, { $set: { status: "resolved", updatedAt: new Date() } })

        await revokeUserSessions(objectId)

        const { text, html } = passwordResetEmail({ name: user.name, password: body.password })
        await sendMail({ to: user.email, subject: "Vaakya: your password has been reset", text, html })
      }
    }

    return Response.json({ ok: true, user: serializeUser(user) })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "system_admin_user_update_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "User could not be updated." }, { status: 500 })
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  if (!(await isSysaAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 })

  try {
    const { id } = await context.params
    if (!ObjectId.isValid(id)) return Response.json({ error: "Invalid user id." }, { status: 400 })
    const userId = new ObjectId(id)
    await Promise.all([(await usersCollection()).deleteOne({ _id: userId }), revokeUserSessions(userId)])
    return Response.json({ ok: true })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "system_admin_user_delete_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "User could not be deleted." }, { status: 500 })
  }
}
