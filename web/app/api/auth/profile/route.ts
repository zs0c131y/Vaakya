import { requireCurrentUser, usersCollection } from "@/lib/auth"
import { logServerError } from "@/lib/logging"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function PUT(req: Request) {
  const { user } = await requireCurrentUser()

  try {
    const { name = "" } = await req.json()
    const cleanName = String(name).trim().replace(/\s+/g, " ")
    if (cleanName.length < 2 || cleanName.length > 100) {
      return Response.json({ error: "Enter a name between 2 and 100 characters." }, { status: 400 })
    }

    await (await usersCollection()).updateOne(
      { _id: user._id },
      { $set: { name: cleanName, updatedAt: new Date() } },
    )

    return Response.json({ ok: true, name: cleanName })
  } catch (error) {
    logServerError("profile_update_failed", error)
    return Response.json({ error: "Profile could not be updated." }, { status: 500 })
  }
}
