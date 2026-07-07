"use client"

import { FormEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, ArrowRight } from "lucide-react"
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
    <main className="grid min-h-[100dvh] place-items-center bg-paper px-5 py-10 text-ink-body">
      <section className="panel w-full max-w-lg p-7 sm:p-9">
        <div className="mb-8">
          <p className="eyebrow">Account security</p>
          <h1 className="mt-4 text-[1.85rem]">Change temporary password</h1>
          <p className="mt-3 text-sm leading-6 text-ink-muted">
            {name}, your account is signed in as <strong className="font-semibold text-ink-strong">{email}</strong>.
            Choose a private password before continuing.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-5">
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

          <div className="note-warn">
            <strong className="font-semibold">Skip notice:</strong> if this prompt is skipped, password changes
            will only be available through the reset password flow.
          </div>

          {error && (
            <p className="note-danger">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-line-faint pt-5 sm:flex-row sm:justify-end">
            <button type="button" onClick={skip} disabled={loading || skipping} className="btn-secondary">
              {skipping ? "Continuing..." : "Skip for now"}
            </button>
            <button type="submit" disabled={loading || skipping} className="btn-primary">
              {loading ? "Saving..." : "Change password"}
              <ArrowRight size={16} />
            </button>
          </div>
        </form>
      </section>
    </main>
  )
}
