"use client"

import { FormEvent, useState } from "react"
import { AlertCircle, CheckCircle2, KeyRound, LogOut, Save } from "lucide-react"
import PasswordInput from "@/components/PasswordInput"

type Account = { name: string; email: string; phone?: string }

export default function SystemAdminSettingsForm({ account, onSaved }: { account: Account; onSaved: (account: Account) => void }) {
  const [name, setName] = useState(account.name)
  const [email, setEmail] = useState(account.email)
  const [phone, setPhone] = useState(account.phone || "")
  const [currentPassword, setCurrentPassword] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [saving, setSaving] = useState(false)
  const [endingOtherSessions, setEndingOtherSessions] = useState(false)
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
        body: JSON.stringify({ name, email, phone, currentPassword, ...(password ? { password } : {}) }),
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

  const endOtherSessions = async () => {
    setError("")
    setSuccess("")
    setEndingOtherSessions(true)
    try {
      const res = await fetch("/api/sysa/session", { method: "DELETE" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Other sessions could not be ended.")
      setSuccess("Other administrator sessions have been ended.")
    } catch (sessionError) {
      setError(sessionError instanceof Error ? sessionError.message : "Other sessions could not be ended.")
    } finally {
      setEndingOtherSessions(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 p-5 sm:p-6">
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
      <div className="flex flex-col gap-3 rounded-el border border-line-faint bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-sm font-extrabold text-espresso">Signed-in sessions</p><p className="mt-1 text-xs leading-5 text-taupe">End other administrator sessions while keeping this session active.</p></div>
        <button type="button" onClick={endOtherSessions} disabled={endingOtherSessions} className="btn-secondary shrink-0 disabled:opacity-60"><LogOut size={15} />{endingOtherSessions ? "Ending sessions..." : "End other sessions"}</button>
      </div>
      {error && <p className="note-danger" role="alert"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</p>}
      {success && <p className="note-ok" role="status"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--sage)]" />{success}</p>}
      <div className="flex justify-end border-t border-line-faint pt-5"><button type="submit" disabled={saving} className="btn-primary disabled:opacity-60"><Save size={16} />{saving ? "Saving..." : "Save changes"}</button></div>
    </form>
  )
}
