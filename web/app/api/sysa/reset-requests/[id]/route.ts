import { ObjectId } from "mongodb"
import { isSysaAuthenticated } from "@/lib/auth"
import { formatMongoError, getVaakyaDb } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function PATCH(req: Request, context: RouteContext) {
  if (!(await isSysaAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 })

  try {
    const { id } = await context.params
    if (!ObjectId.isValid(id)) return Response.json({ error: "Invalid request id." }, { status: 400 })
    const { status = "resolved" } = await req.json()
    await (await getVaakyaDb()).collection("password_reset_requests").updateOne(
      { _id: new ObjectId(id) },
      { $set: { status: status === "dismissed" ? "dismissed" : "resolved", updatedAt: new Date() } },
    )
    return Response.json({ ok: true })
  } catch (error) {
    console.error("Reset request update error:", formatMongoError(error))
    return Response.json({ error: "Reset request could not be updated." }, { status: 500 })
  }
}

