"use client"

import { FormEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, ArrowRight, CheckCircle2, LockKeyhole } from "lucide-react"
import PasswordInput from "@/components/PasswordInput"

export default function ChangePasswordForm({ name, email }: { name: string; email: string }) {
  const router = useRouter()
  const [currentPassword, setCurrentPassword] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [skipping, setSkipping] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    if (password.length < 8) {
      setError("Enter a new password with at least 8 characters.")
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
        body: JSON.stringify({ currentPassword, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Password could not be changed.")
      router.push(data.redirectTo || "/dashboard")
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password could not be changed.")
    } finally {
      setLoading(false)
    }
  }

  const skip = async () => {
    setError("")
    setSkipping(true)
    try {
      const res = await fetch("/api/auth/change-password", { method: "DELETE" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Password change prompt could not be dismissed.")
      router.push(data.redirectTo || "/dashboard")
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password change prompt could not be dismissed.")
    } finally {
      setSkipping(false)
    }
  }

  return (
    <main className="grid min-h-[100dvh] place-items-center bg-[#f7f4ee] px-5 py-10 text-ink-body">
      <section className="w-full max-w-lg rounded-lg border border-black/10 bg-[#fffdf8] p-6 shadow-panel sm:p-8">
        <div className="mb-6">
          <div className="mb-4 grid h-12 w-12 place-items-center rounded-lg bg-brand/10 text-brand">
            <LockKeyhole size={22} />
          </div>
          <p className="text-xs font-black uppercase tracking-[0.14em] text-brand">Account security</p>
          <h1 className="mt-2 font-sans text-3xl font-black tracking-tight text-ink-strong">Change temporary password</h1>
          <p className="mt-3 text-sm leading-6 text-ink-muted">
            {name}, your account is signed in as <strong className="text-ink-strong">{email}</strong>. Choose a private password before continuing.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="text-xs font-black uppercase tracking-[0.12em] text-ink-muted">Current password</span>
            <PasswordInput
              value={currentPassword}
              onChange={setCurrentPassword}
              autoComplete="current-password"
              required
              wrapperClassName="mt-2 flex h-12 items-center gap-3 rounded-lg border border-black/10 bg-white px-4 transition focus-within:border-brand"
            />
          </label>
          <label className="block">
            <span className="text-xs font-black uppercase tracking-[0.12em] text-ink-muted">New password</span>
            <PasswordInput
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              minLength={8}
              required
              wrapperClassName="mt-2 flex h-12 items-center gap-3 rounded-lg border border-black/10 bg-white px-4 transition focus-within:border-brand"
            />
          </label>
          <label className="block">
            <span className="text-xs font-black uppercase tracking-[0.12em] text-ink-muted">Confirm password</span>
            <PasswordInput
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              minLength={8}
              required
              wrapperClassName="mt-2 flex h-12 items-center gap-3 rounded-lg border border-black/10 bg-white px-4 transition focus-within:border-brand"
            />
          </label>

          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
            <strong>Skip notice:</strong> If this prompt is skipped, password changes will only be available through the reset password flow.
          </div>

          {error && (
            <p className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={skip} disabled={loading || skipping} className="btn-secondary h-11 rounded-lg">
              {skipping ? "Continuing..." : "Skip for now"}
            </button>
            <button type="submit" disabled={loading || skipping} className="btn-primary h-11 rounded-lg">
              {loading ? "Saving..." : "Change password"}
              {loading ? <CheckCircle2 size={16} /> : <ArrowRight size={16} />}
            </button>
          </div>
        </form>
      </section>
    </main>
  )
}
