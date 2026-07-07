import { hashPassword, isSysaAuthenticated, type UserRole, usersCollection } from "@/lib/auth"
import { accountInviteEmail, sendMail } from "@/lib/mail"
import { formatMongoError } from "@/lib/mongodb"
import { appOrigin } from "@/lib/url"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const roles: UserRole[] = ["clinician", "researcher", "admin"]

export async function GET() {
  if (!(await isSysaAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 })

  try {
    const users = await (await usersCollection())
      .find({})
      .project({ passwordHash: 0 })
      .sort({ createdAt: -1 })
      .toArray()
    return Response.json({ users: users.map((user) => ({ ...user, _id: user._id.toString() })) })
  } catch (error) {
    console.error("Sysa users fetch error:", formatMongoError(error))
    return Response.json({ error: "Users could not be loaded." }, { status: 500 })
  }
}

export async function POST(req: Request) {
  if (!(await isSysaAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 })

  try {
    const { email = "", name = "", password = "", role = "clinician" } = await req.json()
    const normalizedEmail = String(email).trim().toLowerCase()
    const cleanName = String(name).trim()
    const cleanRole = roles.includes(role) ? role : "clinician"

    if (!normalizedEmail || !cleanName || String(password).length < 8) {
      return Response.json({ error: "Name, email, and an 8+ character password are required." }, { status: 400 })
    }

    const users = await usersCollection()
    await users.createIndex({ email: 1 }, { unique: true })
    const now = new Date()
    const insertResult = await users.insertOne({
      email: normalizedEmail,
      name: cleanName,
      role: cleanRole,
      passwordHash: hashPassword(String(password)),
      passwordChangeRecommended: true,
      active: true,
      createdAt: now,
      updatedAt: now,
    })

    const loginUrl = `${appOrigin(req)}/login`
    const { text, html } = accountInviteEmail({
      name: cleanName,
      email: normalizedEmail,
      password: String(password),
      role: cleanRole,
      loginUrl,
    })
    const emailResult = await sendMail({
      to: normalizedEmail,
      subject: "Welcome to Vaakya",
      text,
      html,
    })

    return Response.json(
      {
        ok: true,
        emailSent: emailResult.ok,
        user: {
          _id: insertResult.insertedId.toString(),
          email: normalizedEmail,
          name: cleanName,
          role: cleanRole,
          passwordChangeRecommended: true,
          active: true,
          createdAt: now,
          updatedAt: now,
        },
      },
      { status: 201 },
    )
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && error.code === 11000) {
      return Response.json({ error: "A user with that email already exists." }, { status: 409 })
    }
    console.error("Sysa user create error:", formatMongoError(error))
    return Response.json({ error: "User could not be created." }, { status: 500 })
  }
}
