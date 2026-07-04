import { ObjectId } from "mongodb"
import { hashPassword, isSysaAuthenticated, type UserRole, usersCollection } from "@/lib/auth"
import { passwordResetEmail, sendMail } from "@/lib/mail"
import { formatMongoError, getVaakyaDb } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const roles: UserRole[] = ["clinician", "researcher", "admin"]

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

    const isPasswordReset = typeof body.password === "string" && body.password.length >= 8
    if (isPasswordReset) {
      update.passwordHash = hashPassword(body.password)
    }

    const objectId = new ObjectId(id)
    await (await usersCollection()).updateOne({ _id: objectId }, { $set: update })

    if (isPasswordReset) {
      const user = await (await usersCollection()).findOne({ _id: objectId })
      if (user) {
        await (await getVaakyaDb())
          .collection("password_reset_requests")
          .updateMany({ email: user.email, status: "open" }, { $set: { status: "resolved", updatedAt: new Date() } })

        const { text, html } = passwordResetEmail({ name: user.name, password: body.password })
        await sendMail({ to: user.email, subject: "Vaakya: your password has been reset", text, html })
      }
    }

    return Response.json({ ok: true })
  } catch (error) {
    console.error("Sysa user update error:", formatMongoError(error))
    return Response.json({ error: "User could not be updated." }, { status: 500 })
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  if (!(await isSysaAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 })

  try {
    const { id } = await context.params
    if (!ObjectId.isValid(id)) return Response.json({ error: "Invalid user id." }, { status: 400 })
    await (await usersCollection()).deleteOne({ _id: new ObjectId(id) })
    return Response.json({ ok: true })
  } catch (error) {
    console.error("Sysa user delete error:", formatMongoError(error))
    return Response.json({ error: "User could not be deleted." }, { status: 500 })
  }
}

