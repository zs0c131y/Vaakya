import { listUserSessions, requireCurrentUser, revokeUserSession, revokeUserSessions } from "@/lib/auth"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const { user, session } = await requireCurrentUser({ allowPasswordChange: true })
  return Response.json({ sessions: await listUserSessions(user._id, session.tokenHash) })
}

export async function DELETE(req: Request) {
  const { user, session } = await requireCurrentUser({ allowPasswordChange: true })
  const sessionId = new URL(req.url).searchParams.get("id")

  try {
    if (sessionId) {
      await revokeUserSession(user._id, sessionId, session.tokenHash)
    } else {
      await revokeUserSessions(user._id, session.tokenHash)
    }
    return Response.json({ ok: true, sessions: await listUserSessions(user._id, session.tokenHash) })
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Session could not be ended." }, { status: 400 })
  }
}
