import { hashPassword, isSysaAuthenticated, type UserRole, usersCollection } from "@/lib/auth"
import { accountInviteEmail, sendMail } from "@/lib/mail"
import { validatePassword } from "@/lib/password"
import { appOrigin } from "@/lib/url"

export const runtime = "nodejs"
const roles: UserRole[] = ["clinician", "researcher", "admin"]

export async function POST(req: Request) {
  if (!(await isSysaAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 })
  const { invites } = await req.json() as { invites?: { name?: string; email?: string; role?: string; password?: string }[] }
  if (!Array.isArray(invites) || invites.length < 1 || invites.length > 50) return Response.json({ error: "Provide between 1 and 50 invitations." }, { status: 400 })
  const users = await usersCollection()
  const results: { email: string; ok: boolean; error?: string }[] = []
  for (const invite of invites) {
    const name = String(invite.name || "").trim(); const email = String(invite.email || "").trim().toLowerCase(); const password = String(invite.password || "")
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) { results.push({ email, ok: false, error: "Name and valid email are required." }); continue }
    const check = await validatePassword(password)
    if (!check.ok) { results.push({ email, ok: false, error: check.error }); continue }
    const role = roles.includes(invite.role as UserRole) ? invite.role as UserRole : "clinician"
    try {
      const now = new Date(); await users.insertOne({ name, email, role, passwordHash: hashPassword(password), passwordChangeRecommended: true, active: true, createdAt: now, updatedAt: now })
      const { text, html } = accountInviteEmail({ name, email, password, role, loginUrl: `${appOrigin(req)}/login` }); await sendMail({ to: email, subject: "Welcome to Vaakya", text, html })
      results.push({ email, ok: true })
    } catch { results.push({ email, ok: false, error: "Account already exists or could not be created." }) }
  }
  return Response.json({ results, created: results.filter((item) => item.ok).length })
}
