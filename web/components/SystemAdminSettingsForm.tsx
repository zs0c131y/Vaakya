"use client"

import { FormEvent, useState } from "react"
import { AlertCircle, CheckCircle2, KeyRound, MonitorSmartphone, Palette, Save, UserRound } from "lucide-react"
import PasswordInput from "@/components/PasswordInput"
import SessionsPanel from "@/components/SessionsPanel"
import AvatarColorPicker from "@/components/AvatarColorPicker"
import Tabs from "@/components/Tabs"
import { avatarColorStyle, type AvatarColorId } from "@/lib/avatar-colors"

type Account = { name: string; email: string; phone?: string; avatarColor?: string }

function initials(name: string) {
  return (name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("")) || "?"
}

export default function SystemAdminSettingsForm({ account, onSaved }: { account: Account; onSaved: (account: Account) => void }) {
  const [name, setName] = useState(account.name)
  const [email, setEmail] = useState(account.email)
  const [phone, setPhone] = useState(account.phone || "")
  const [avatarColor, setAvatarColor] = useState(account.avatarColor)
  const [savingAvatarColor, setSavingAvatarColor] = useState(false)
  const [currentPassword, setCurrentPassword] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [saving, setSaving] = useState(false)
  const credentialsChanging = email.trim().toLowerCase() !== account.email.toLowerCase() || Boolean(password)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setSuccess("")
    if (password && password !== confirmPassword) {
      setError("New passwords do not match.")
      return
    }
    setSaving(true)
    try {
      const res = await fetch("/api/sysa/session", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, currentPassword, avatarColor, ...(password ? { password } : {}) }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Account could not be updated.")
      setCurrentPassword("")
      setPassword("")
      setConfirmPassword("")
      onSaved(data.account)
      setSuccess("Account settings updated.")
    } catch (error) {
      setError(error instanceof Error ? error.message : "Account could not be updated.")
    } finally {
      setSaving(false)
    }
  }

  const saveAvatarColor = async (id: AvatarColorId) => {
    const previous = avatarColor
    setAvatarColor(id)
    setSavingAvatarColor(true)
    try {
      const res = await fetch("/api/sysa/session", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: account.name, email: account.email, phone: account.phone || "", avatarColor: id }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Avatar color could not be updated.")
      onSaved(data.account)
      setAvatarColor(data.account.avatarColor)
    } catch {
      setAvatarColor(previous)
    } finally {
      setSavingAvatarColor(false)
    }
  }

  return (
    <div className="space-y-5">
      <section className="panel overflow-hidden">
        <div className="flex flex-col gap-5 border-b border-line-faint bg-card px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-7">
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full border-4 border-peach-light text-xl font-extrabold" style={avatarColorStyle(avatarColor)}>
              {initials(account.name)}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terra-deep">Administrator profile</p>
              <h2 className="mt-1 truncate font-display text-[1.8rem] leading-tight text-espresso sm:text-[2rem]">{account.name}</h2>
              <p className="mt-1.5 truncate text-sm text-taupe-dark">{account.email}</p>
            </div>
          </div>
          <span className="stamp stamp-terra w-fit">System administrator</span>
        </div>
      </section>

      <Tabs
        tabs={[
          {
            key: "profile",
            label: "Profile & security",
            icon: UserRound,
            content: (
              <div className="space-y-5">
                <section className="panel p-5 sm:p-6">
                  <div className="border-b border-line-faint pb-5">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-espresso"><Palette size={17} className="text-terra" />Avatar color</div>
                    <p className="mt-1.5 text-sm text-taupe">Personalize the initials avatar shown in the admin console.</p>
                  </div>
                  <div className="mt-4"><AvatarColorPicker value={avatarColor} onChange={saveAvatarColor} disabled={savingAvatarColor} /></div>
                </section>

                <form onSubmit={submit} className="panel space-y-5 p-5 sm:p-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block"><span className="field-label">Name</span><span className="field"><input value={name} onChange={(event) => setName(event.target.value)} className="field-input" autoComplete="name" minLength={2} maxLength={100} required /></span></label>
                    <label className="block"><span className="field-label">Email</span><span className="field"><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="field-input" autoComplete="email" required /></span></label>
                  </div>
                  <label className="block"><span className="field-label">Phone number</span><span className="field"><input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="field-input" autoComplete="tel" placeholder="Optional" /></span></label>
                  <div className="rounded-el border border-line-faint bg-oat p-4">
                    <p className="flex items-center gap-2 text-sm font-extrabold text-espresso"><KeyRound size={16} className="text-terra" />Confirm changes</p>
                    <p className="mt-1 text-xs leading-5 text-taupe">A current password is required only when changing your email or password. Leave the new-password fields empty to keep it unchanged.</p>
                    <div className="mt-4 grid gap-4 sm:grid-cols-3">
                      <label className="block min-w-0"><span className="field-label">Current password</span><PasswordInput value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" required={credentialsChanging} wrapperClassName="field" inputClassName="field-input" /></label>
                      <label className="block"><span className="field-label">New password</span><PasswordInput value={password} onChange={setPassword} autoComplete="new-password" wrapperClassName="field" inputClassName="field-input" /></label>
                      <label className="block"><span className="field-label">Confirm new password</span><PasswordInput value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" wrapperClassName="field" inputClassName="field-input" /></label>
                    </div>
                  </div>
                  {error && <p className="note-danger" role="alert"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</p>}
                  {success && <p className="note-ok" role="status"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--sage)]" />{success}</p>}
                  <div className="flex justify-end border-t border-line-faint pt-5"><button type="submit" disabled={saving} className="btn-primary disabled:opacity-60"><Save size={16} />{saving ? "Saving..." : "Save changes"}</button></div>
                </form>
              </div>
            ),
          },
          {
            key: "sessions",
            label: "Sessions",
            icon: MonitorSmartphone,
            content: (
              <section className="panel p-5 sm:p-6">
                <SessionsPanel endpoint="/api/sysa/session" label="administrator" />
              </section>
            ),
          },
        ]}
      />
    </div>
  )
}
