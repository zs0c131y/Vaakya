import { consumePasswordResetToken, findPasswordResetToken } from "@/lib/auth"
import { formatMongoError } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  try {
    const token = new URL(req.url).searchParams.get("token") || ""
    const record = await findPasswordResetToken(token)
    return Response.json({ valid: Boolean(record) })
  } catch (error) {
    console.error("Reset token check error:", formatMongoError(error))
    return Response.json({ valid: false }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { token = "", password = "" } = await req.json()
    if (!token || String(password).length < 8) {
      return Response.json({ error: "A token and an 8+ character password are required." }, { status: 400 })
    }

    const result = await consumePasswordResetToken(token, String(password))
    if (!result.ok) {
      return Response.json({ error: "This reset link is invalid or has expired." }, { status: 400 })
    }

    return Response.json({ ok: true })
  } catch (error) {
    console.error("Reset password error:", formatMongoError(error))
    return Response.json({ error: "Password reset is temporarily unavailable." }, { status: 500 })
  }
}
