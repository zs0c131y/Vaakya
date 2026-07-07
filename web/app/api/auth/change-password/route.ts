import { hashPassword, requireCurrentUser, verifyPassword, usersCollection } from "@/lib/auth"
import { formatMongoError } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const { user } = await requireCurrentUser()

  try {
    const { currentPassword = "", password = "" } = await req.json()
    if (!currentPassword || String(password).length < 8) {
      return Response.json({ error: "Current password and a new password with at least 8 characters are required." }, { status: 400 })
    }

    if (!verifyPassword(String(currentPassword), user.passwordHash)) {
      return Response.json({ error: "Current password is incorrect." }, { status: 401 })
    }

    await (await usersCollection()).updateOne(
      { _id: user._id },
      {
        $set: {
          passwordHash: hashPassword(String(password)),
          passwordChangeRecommended: false,
          passwordChangedAt: new Date(),
          updatedAt: new Date(),
        },
        $unset: { passwordChangeSkippedAt: "" },
      },
    )

    return Response.json({ ok: true, redirectTo: "/dashboard" })
  } catch (error) {
    console.error("Password change error:", formatMongoError(error))
    return Response.json({ error: "Password could not be changed." }, { status: 500 })
  }
}

export async function DELETE() {
  const { user } = await requireCurrentUser()

  try {
    await (await usersCollection()).updateOne(
      { _id: user._id },
      {
        $set: {
          passwordChangeRecommended: false,
          passwordChangeSkippedAt: new Date(),
          updatedAt: new Date(),
        },
      },
    )

    return Response.json({ ok: true, redirectTo: "/dashboard" })
  } catch (error) {
    console.error("Password change skip error:", formatMongoError(error))
    return Response.json({ error: "Password change prompt could not be dismissed." }, { status: 500 })
  }
}
