import { getSysaAccount, getSysaSession, revokeOtherSysaSessions, updateSysaAccount } from "@/lib/auth"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const session = await getSysaSession()
  if (!session) return Response.json({ error: "Unauthorized." }, { status: 401 })

  return Response.json({ account: await getSysaAccount(session) })
}

export async function PATCH(req: Request) {
  const session = await getSysaSession()
  if (!session) return Response.json({ error: "Unauthorized." }, { status: 401 })

  try {
    const body = await req.json()
    return Response.json({ ok: true, account: await updateSysaAccount(session, body) })
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Account could not be updated." }, { status: 400 })
  }
}

export async function DELETE() {
  const session = await getSysaSession()
  if (!session) return Response.json({ error: "Unauthorized." }, { status: 401 })
  await revokeOtherSysaSessions(session)
  return Response.json({ ok: true })
}
