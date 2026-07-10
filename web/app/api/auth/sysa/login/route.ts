import { authenticateSysa, createSysaSession } from "@/lib/auth"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  try {
    const { email = "", password = "" } = await req.json()
    const normalizedEmail = String(email).trim().toLowerCase()
    if (!(await authenticateSysa(normalizedEmail, String(password)))) {
      return Response.json({ error: "Invalid system admin credentials." }, { status: 401 })
    }

    await createSysaSession(normalizedEmail)
    return Response.json({ ok: true, redirectTo: "/sysa" })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "system_admin_login_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "Account services are temporarily unavailable. Please try again shortly." }, { status: 503 })
  }
}
