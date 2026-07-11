import { randomBytes } from "crypto"
import { createPasswordResetToken, hashPassword, isSysaAuthenticated, type UserRole, usersCollection } from "@/lib/auth"
import { accountSetupEmail, sendMail } from "@/lib/mail"
import { appOrigin } from "@/lib/url"

export const runtime = "nodejs"
const roles: UserRole[] = ["clinician", "researcher", "admin"]

export async function POST(req: Request) {
  if (!(await isSysaAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 })
  const { invites } = await req.json() as { invites?: { email?: string; role?: string }[] }
  if (!Array.isArray(invites) || invites.length < 1 || invites.length > 50) return Response.json({ error: "Provide between 1 and 50 invitations." }, { status: 400 })
  const users = await usersCollection()
  const results: { email: string; ok: boolean; error?: string }[] = []
  const submittedEmails = new Set<string>()
  for (const invite of invites) {
    const email = String(invite.email || "").trim().toLowerCase()
    const role = String(invite.role || "").trim().toLowerCase() as UserRole
    if (!/^\S+@\S+\.\S+$/.test(email)) { results.push({ email, ok: false, error: "A valid email address is required." }); continue }
    if (submittedEmails.has(email)) { results.push({ email, ok: false, error: "This email appears more than once in the file." }); continue }
    submittedEmails.add(email)
    if (!roles.includes(role)) { results.push({ email, ok: false, error: "Role must be clinician, researcher, or admin." }); continue }
    try {
      const now = new Date()
      const user = await users.insertOne({
        name: email.split("@")[0] || "New user",
        email,
        role,
        passwordHash: hashPassword(randomBytes(32).toString("base64url")),
        passwordChangeRecommended: true,
        active: true,
        createdAt: now,
        updatedAt: now,
      })
      const token = await createPasswordResetToken(user.insertedId, email)
      const { text, html } = accountSetupEmail({ email, role, setupUrl: `${appOrigin(req)}/reset-password?token=${token}` })
      const emailResult = await sendMail({ to: email, subject: "Finish setting up your Vaakya account", text, html })
      if (!emailResult.ok) {
        await users.deleteOne({ _id: user.insertedId })
        results.push({ email, ok: false, error: "The setup email could not be sent." })
        continue
      }
      results.push({ email, ok: true })
    } catch { results.push({ email, ok: false, error: "Account already exists or could not be created." }) }
  }
  return Response.json({ results, created: results.filter((item) => item.ok).length })
}
