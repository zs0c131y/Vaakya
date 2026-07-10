import { isSysaAuthenticated } from "@/lib/auth"
import { getVaakyaDb } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  if (!(await isSysaAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 })

  try {
    const requests = await (await getVaakyaDb())
      .collection("password_reset_requests")
      .find({ status: "open" })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray()
    return Response.json({ requests: requests.map((request) => ({ ...request, _id: request._id.toString() })) })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "reset_requests_fetch_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "Reset requests could not be loaded." }, { status: 500 })
  }
}
