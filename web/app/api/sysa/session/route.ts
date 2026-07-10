import { getSysaSession } from "@/lib/auth"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const session = await getSysaSession()
  if (!session) return Response.json({ error: "Unauthorized." }, { status: 401 })

  return Response.json({ account: { email: session.email } })
}
