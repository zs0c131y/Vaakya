"use client"

import { FormEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, ArrowRight } from "lucide-react"
import PasswordInput from "@/components/PasswordInput"

export default function ChangePasswordForm({ name, email }: { name: string; email: string }) {
  const router = useRouter()
  const [profileName, setProfileName] = useState(name)
  const [profileEmail, setProfileEmail] = useState(email)
  const [currentPassword, setCurrentPassword] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      setError("Use at least 8 characters, including an uppercase letter, a number, and a special character.")
      return
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      return
    }

    setLoading(true)
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, password, name: profileName, email: profileEmail }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Password could not be changed.")
      router.replace(data.redirectTo || "/dashboard")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password could not be changed.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-[100dvh] place-items-center bg-paper px-5 py-10 text-ink-body">
      <section className="panel w-full max-w-lg p-7 sm:p-9">
        <div className="mb-8">
          <p className="eyebrow">Account security</p>
          <h1 className="mt-4 text-[1.85rem]">Set up your account</h1>
          <p className="mt-3 text-sm leading-6 text-ink-muted">
            Confirm your profile details and choose a private password before continuing.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <div className="rounded-el border border-line-faint bg-oat p-4">
            <p className="text-sm font-extrabold text-espresso">Profile details</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="field-label">Name</span><span className="field"><input value={profileName} onChange={(event) => setProfileName(event.target.value)} className="field-input" autoComplete="name" minLength={2} maxLength={100} required /></span></label>
              <label className="block"><span className="field-label">Email</span><span className="field"><input type="email" value={profileEmail} onChange={(event) => setProfileEmail(event.target.value)} className="field-input" autoComplete="email" required /></span></label>
            </div>
          </div>
          <label className="block">
            <span className="field-label">Current password</span>
            <PasswordInput
              value={currentPassword}
              onChange={setCurrentPassword}
              autoComplete="current-password"
              required
              wrapperClassName="field"
              inputClassName="field-input"
            />
          </label>
          <label className="block">
            <span className="field-label">New password</span>
            <PasswordInput
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              minLength={8}
              required
              wrapperClassName="field"
              inputClassName="field-input"
            />
            <span className="mt-1 block text-xs leading-5 text-taupe">Use at least 8 characters, including an uppercase letter, a number, and a special character.</span>
          </label>
          <label className="block">
            <span className="field-label">Confirm password</span>
            <PasswordInput
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              minLength={8}
              required
              wrapperClassName="field"
              inputClassName="field-input"
            />
          </label>

          {error && (
            <p className="note-danger" role="alert">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              {error}
            </p>
          )}

          <div className="flex justify-end border-t border-line-faint pt-5">
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? "Saving…" : "Save and continue"}
              <ArrowRight size={16} />
            </button>
          </div>
        </form>
      </section>
    </main>
  )
}
