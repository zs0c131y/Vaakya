import { consumePasswordResetToken, findPasswordResetToken } from "@/lib/auth"
import { validatePassword } from "@/lib/password"
import { logServerError } from "@/lib/logging"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  try {
    const token = new URL(req.url).searchParams.get("token") || ""
    const record = await findPasswordResetToken(token)
    return Response.json({ valid: Boolean(record) })
  } catch (error) {
    logServerError("reset_token_check_failed", error)
    return Response.json({ valid: false }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { token = "", password = "" } = await req.json()
    if (!token) {
      return Response.json({ error: "A reset link and a new password are required." }, { status: 400 })
    }
    const passwordCheck = await validatePassword(String(password))
    if (!passwordCheck.ok) return Response.json({ error: passwordCheck.error }, { status: 400 })

    const result = await consumePasswordResetToken(token, String(password))
    if (!result.ok) {
      return Response.json({ error: "This reset link is invalid or has expired." }, { status: 400 })
    }

    return Response.json({ ok: true })
  } catch (error) {
    logServerError("password_reset_failed", error)
    return Response.json({ error: "Password reset is temporarily unavailable." }, { status: 500 })
  }
}
