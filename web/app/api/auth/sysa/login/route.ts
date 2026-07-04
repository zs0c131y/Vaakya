import { createSysaSession, sysaCredentials } from "@/lib/auth"
import { formatMongoError } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  try {
    const { email = "", password = "" } = await req.json()
    const configured = sysaCredentials()
    if (!configured.email || !configured.password) {
      return Response.json({ error: "SYSA_EMAIL and SYSA_PASSWORD are not configured." }, { status: 503 })
    }

    if (
      String(email).trim().toLowerCase() !== configured.email.trim().toLowerCase() ||
      String(password) !== configured.password
    ) {
      return Response.json({ error: "Invalid system admin credentials." }, { status: 401 })
    }

    await createSysaSession(configured.email.trim().toLowerCase())
    return Response.json({ ok: true, redirectTo: "/sysa" })
  } catch (error) {
    console.error("Sysa login error:", formatMongoError(error))
    return Response.json({ error: "System admin login is temporarily unavailable." }, { status: 500 })
  }
}

