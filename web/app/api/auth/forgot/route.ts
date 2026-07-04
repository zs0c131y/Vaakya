import { usersCollection } from "@/lib/auth"
import { formatMongoError, getVaakyaDb } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  try {
    const { email = "" } = await req.json()
    const normalizedEmail = String(email).trim().toLowerCase()
    if (!normalizedEmail) {
      return Response.json({ error: "Email is required." }, { status: 400 })
    }

    const user = await (await usersCollection()).findOne({ email: normalizedEmail, active: true })
    if (user) {
      await (await getVaakyaDb()).collection("password_reset_requests").insertOne({
        userId: user._id,
        email: normalizedEmail,
        status: "open",
        createdAt: new Date(),
      })
    }

    return Response.json({
      ok: true,
      message: "If that account exists, a reset request has been sent to the system administrator.",
    })
  } catch (error) {
    console.error("Forgot password error:", formatMongoError(error))
    return Response.json({ error: "Password reset is temporarily unavailable." }, { status: 500 })
  }
}

