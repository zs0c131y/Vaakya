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
    <main className="grid min-h-[100dvh] place-items-center bg-[#f7f4ee] px-5 py-10 text-ink-body">
      <div className="w-full max-w-md">
        <Link href="/login" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-ink-muted hover:text-ink-strong">
          <ArrowLeft size={15} />
          Back to sign in
        </Link>
        <div className="surface p-6 sm:p-8">
          <div className="mb-7">
            <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand">
              <Mail size={22} />
            </div>
            <h1 className="text-3xl">Reset access</h1>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              Enter your account email. We'll send you a confirmation, and a system administrator will issue a new password shortly after.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="text-xs font-black uppercase tracking-[0.12em] text-ink-muted">Account email</span>
              <span className="mt-2 flex h-12 items-center gap-3 rounded-2xl border border-black/10 bg-white px-4">
                <Mail size={17} className="text-ink-muted" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-sm text-ink-strong outline-none"
                  required
                />
              </span>
            </label>

            {message && (
              <p className="flex items-start gap-2 rounded-2xl border border-emerald-700/15 bg-emerald-50 px-4 py-3 text-sm leading-6 text-ink-body">
                <CheckCircle2 size={16} className="mt-1 shrink-0 text-[var(--ok)]" />
                {message}
              </p>
            )}
            {error && <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Submitting..." : "Request reset"}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}

