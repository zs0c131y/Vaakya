"use client"

import Link from "next/link"
import { FormEvent, useState } from "react"
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    setLoading(true)
    try {
      const res = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Could not submit reset request.")
      setMessage(data.message || "Reset request submitted.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit reset request.")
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
            <h1 className="mt-4 text-[2rem]">Reset access</h1>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              Enter your account email and we&apos;ll send you a link to set a new password yourself.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            <label className="block">
              <span className="field-label">Account email</span>
              <span className="field">
                <Mail size={16} className="shrink-0 text-ink-muted" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="field-input"
                  autoComplete="email"
                  required
                />
              </span>
            </label>

            {message && (
              <p className="note-ok" role="status">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--ok)]" />
                {message}
              </p>
            )}
            {error && <p className="note-danger" role="alert">{error}</p>}

            <button type="submit" disabled={loading} className="btn-primary h-12 w-full">
              {loading ? "Submitting…" : "Send reset link"}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}
