"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { FormEvent, useState } from "react"
import { ArrowRight, LockKeyhole, Mail, Stethoscope } from "lucide-react"

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Unable to sign in.")
      router.push(data.redirectTo || "/dashboard")
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-[100dvh] bg-[#f7f4ee] text-ink-body lg:grid-cols-[minmax(0,0.92fr)_minmax(420px,0.68fr)]">
      <section className="relative hidden overflow-hidden bg-[#101828] p-10 text-white lg:block">
        <Link href="/" className="inline-flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-sm font-black">V</span>
          <span className="font-display text-2xl">Vaakya</span>
        </Link>
        <div className="flex h-full max-h-[760px] flex-col justify-center">
          <div className="max-w-xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-black uppercase tracking-[0.14em] text-emerald-200">
              <Stethoscope size={14} />
              Clinician workspace
            </div>
            <h1 className="text-5xl leading-[1.02] text-white">Review caregiver observations without hunting through chats.</h1>
            <p className="mt-5 text-base leading-8 text-slate-300">
              Access structured screening transcripts, triage status, and shared records from one quiet clinical dashboard.
            </p>
          </div>
        </div>
      </section>

      <section className="flex min-h-[100dvh] items-center justify-center px-5 py-10 sm:px-7">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-sm font-black text-white">V</span>
              <span className="font-display text-2xl text-ink-strong">Vaakya</span>
            </Link>
          </div>

          <div className="surface p-6 sm:p-8">
            <div className="mb-7">
              <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand">
                <LockKeyhole size={22} />
              </div>
              <h2 className="text-3xl">Sign in</h2>
              <p className="mt-2 text-sm leading-6 text-ink-muted">For clinicians and research reviewers with a Vaakya account.</p>
            </div>

            <form onSubmit={submit} className="space-y-4">
              <label className="block">
                <span className="text-xs font-black uppercase tracking-[0.12em] text-ink-muted">Email</span>
                <span className="mt-2 flex h-12 items-center gap-3 rounded-2xl border border-black/10 bg-white px-4">
                  <Mail size={17} className="text-ink-muted" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-sm text-ink-strong outline-none"
                    required
                  />
                </span>
              </label>

              <label className="block">
                <span className="text-xs font-black uppercase tracking-[0.12em] text-ink-muted">Password</span>
                <span className="mt-2 flex h-12 items-center gap-3 rounded-2xl border border-black/10 bg-white px-4">
                  <LockKeyhole size={17} className="text-ink-muted" />
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-sm text-ink-strong outline-none"
                    required
                  />
                </span>
              </label>

              {error && <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? "Signing in..." : "Open dashboard"}
                <ArrowRight size={16} />
              </button>
            </form>

            <div className="mt-5 flex items-center justify-between gap-3 text-sm">
              <Link href="/forgot-password" className="font-bold text-brand hover:text-[var(--brand-deep)]">
                Forgot password?
              </Link>
              <Link href="/sysa" className="text-ink-muted hover:text-ink-strong">
                Administrator sign in
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
