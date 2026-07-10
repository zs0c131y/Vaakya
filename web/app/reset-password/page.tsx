"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { FormEvent, useEffect, useState } from "react"
import { ArrowLeft, CheckCircle2 } from "lucide-react"
import PasswordInput from "@/components/PasswordInput"

export default function ResetPasswordPage() {
  const router = useRouter()
  const [token, setToken] = useState("")
  const [checking, setChecking] = useState(true)
  const [valid, setValid] = useState(false)
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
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
      .then((data) => {
        setValid(Boolean(data.valid))
        setName(data.profile?.name || "")
        setEmail(data.profile?.email || "")
      })
      .catch(() => setValid(false))
      .finally(() => setChecking(false))
  }, [])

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
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, name, email }),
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
    <main className="grid min-h-[100dvh] place-items-center bg-paper px-5 py-10 text-ink-body">
      <div className="w-full max-w-md">
        <Link href="/login" className="link-quiet mb-6 inline-flex items-center gap-2 no-underline">
          <ArrowLeft size={14} />
          <span className="underline decoration-[var(--line)] underline-offset-4">Back to sign in</span>
        </Link>

        <div className="panel p-7 sm:p-9">
          <div className="mb-8">
            <p className="eyebrow">Account recovery</p>
            <h1 className="mt-4 text-[2rem]">Restore your account</h1>
            {!checking && valid && !done && (
              <p className="mt-2 text-sm leading-6 text-ink-muted">Confirm your profile details and choose a new password.</p>
            )}
          </div>

          {checking ? (
            <p className="text-sm font-semibold text-taupe">Checking your link...</p>
          ) : done ? (
            <p className="note-ok">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--ok)]" />
              Password updated. Redirecting you to sign in...
            </p>
          ) : !valid ? (
            <p className="note-danger">
              <span>
                This reset link is invalid or has expired. Request a new one from the{" "}
                <Link href="/forgot-password" className="font-semibold underline underline-offset-2">
                  forgot password
                </Link>{" "}
                page.
              </span>
            </p>
          ) : (
            <form onSubmit={submit} className="space-y-5">
              <div className="rounded-el border border-line-faint bg-oat p-4">
                <p className="text-sm font-extrabold text-espresso">Profile details</p>
                <div className="mt-4 space-y-4">
                  <label className="block"><span className="field-label">Name</span><span className="field"><input value={name} onChange={(event) => setName(event.target.value)} className="field-input" autoComplete="name" minLength={2} maxLength={100} required /></span></label>
                  <label className="block"><span className="field-label">Email</span><span className="field"><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="field-input" autoComplete="email" required /></span></label>
                </div>
              </div>
              <label className="block">
                <span className="field-label">New password</span>
                <PasswordInput
                  value={password}
                  onChange={setPassword}
                  autoComplete="new-password"
                  required
                  minLength={8}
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
                  required
                  minLength={8}
                  wrapperClassName="field"
                  inputClassName="field-input"
                />
              </label>
              {error && <p className="note-danger">{error}</p>}
              <button type="submit" disabled={loading} className="btn-primary h-12 w-full">
                {loading ? "Saving..." : "Set new password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
