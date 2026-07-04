"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { FormEvent, useEffect, useState } from "react"
import { ArrowLeft, CheckCircle2, KeyRound } from "lucide-react"
import PasswordInput from "@/components/PasswordInput"

export default function ResetPasswordPage() {
  const router = useRouter()
  const [token, setToken] = useState("")
  const [checking, setChecking] = useState(true)
  const [valid, setValid] = useState(false)
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const urlToken = params.get("token") || ""
    setToken(urlToken)
    if (!urlToken) {
      setChecking(false)
      return
    }
    fetch(`/api/auth/reset-password?token=${encodeURIComponent(urlToken)}`)
      .then((res) => res.json())
      .then((data) => setValid(Boolean(data.valid)))
      .catch(() => setValid(false))
      .finally(() => setChecking(false))
  }, [])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    if (password.length < 8) {
      setError("Password must be at least 8 characters.")
      return
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      return
    }
    setLoading(true)
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Could not reset password.")
      setDone(true)
      setTimeout(() => router.push("/login"), 2500)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset password.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-[100dvh] place-items-center bg-[#f7f4ee] px-5 py-10 text-ink-body">
      <div className="w-full max-w-md">
        <Link href="/login" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-ink-muted hover:text-ink-strong">
          <ArrowLeft size={15} />
          Back to sign in
        </Link>
        <div className="surface p-6 sm:p-8">
          <div className="mb-7">
            <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand">
              <KeyRound size={22} />
            </div>
            <h1 className="text-3xl">Set a new password</h1>
            {!checking && valid && !done && (
              <p className="mt-2 text-sm leading-6 text-ink-muted">Choose a new password for your Vaakya account.</p>
            )}
          </div>

          {checking ? (
            <p className="text-sm text-ink-muted">Checking your link...</p>
          ) : done ? (
            <p className="flex items-start gap-2 rounded-2xl border border-emerald-700/15 bg-emerald-50 px-4 py-3 text-sm leading-6 text-ink-body">
              <CheckCircle2 size={16} className="mt-1 shrink-0 text-[var(--ok)]" />
              Password updated. Redirecting you to sign in...
            </p>
          ) : !valid ? (
            <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
              This reset link is invalid or has expired. Request a new one from the{" "}
              <Link href="/forgot-password" className="font-bold underline">
                forgot password
              </Link>{" "}
              page.
            </p>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <label className="block">
                <span className="text-xs font-black uppercase tracking-[0.12em] text-ink-muted">New password</span>
                <PasswordInput
                  value={password}
                  onChange={setPassword}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  wrapperClassName="mt-2 flex h-12 items-center gap-3 rounded-2xl border border-black/10 bg-white px-4"
                  inputClassName="min-w-0 flex-1 bg-transparent text-sm text-ink-strong outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-black uppercase tracking-[0.12em] text-ink-muted">Confirm password</span>
                <PasswordInput
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  wrapperClassName="mt-2 flex h-12 items-center gap-3 rounded-2xl border border-black/10 bg-white px-4"
                  inputClassName="min-w-0 flex-1 bg-transparent text-sm text-ink-strong outline-none"
                />
              </label>
              {error && <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? "Saving..." : "Set new password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
