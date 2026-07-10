import { createSysaSession, sysaCredentials } from "@/lib/auth"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  try {
    const { email = "", password = "" } = await req.json()
    const configured = sysaCredentials()
    if (!configured.email || !configured.password) {
      return Response.json({ error: "Administrator access is temporarily unavailable." }, { status: 503 })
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
    console.error(JSON.stringify({ level: "error", event: "system_admin_login_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "Account services are temporarily unavailable. Please try again shortly." }, { status: 503 })
  }
}
