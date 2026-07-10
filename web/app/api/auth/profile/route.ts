import { requireCurrentUser, usersCollection } from "@/lib/auth"
import { logServerError } from "@/lib/logging"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function PUT(req: Request) {
  const { user } = await requireCurrentUser({ allowPasswordChange: true })

  try {
    const { name = "", email = "" } = await req.json()
    const cleanName = String(name).trim().replace(/\s+/g, " ")
    const normalizedEmail = String(email).trim().toLowerCase()
    if (cleanName.length < 2 || cleanName.length > 100) {
      return Response.json({ error: "Enter a name between 2 and 100 characters." }, { status: 400 })
    }
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return Response.json({ error: "Enter a valid email address." }, { status: 400 })
    }

    const users = await usersCollection()
    const emailOwner = await users.findOne({ email: normalizedEmail, _id: { $ne: user._id } }, { projection: { _id: 1 } })
    if (emailOwner) return Response.json({ error: "That email address is already associated with another account." }, { status: 409 })

    await users.updateOne(
      { _id: user._id },
      { $set: { name: cleanName, email: normalizedEmail, updatedAt: new Date() } },
    )

    return Response.json({ ok: true, name: cleanName, email: normalizedEmail })
  } catch (error) {
    logServerError("profile_update_failed", error)
    return Response.json({ error: "Profile could not be updated." }, { status: 500 })
  }
}
