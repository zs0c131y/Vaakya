"use client"

import Link from "next/link"
import { FormEvent, useState } from "react"
import { ArrowRight, CheckCircle2, LockKeyhole, Mail } from "lucide-react"
import BrandMark from "@/components/BrandMark"
import PasswordInput from "@/components/PasswordInput"

function ConnectionGraphic() {
  return (
    <svg viewBox="0 0 400 300" aria-hidden className="h-auto w-full max-w-sm opacity-90">
      {/* Scattered observation dots flowing into a structured column */}
      {[
        [40, 60], [70, 130], [50, 210], [110, 90], [95, 250], [140, 170], [130, 40],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="7" fill="#FFF8F2" opacity="0.85" />
      ))}
      {[
        "M40 60 Q 180 80 300 74",
        "M70 130 Q 190 130 300 118",
        "M50 210 Q 200 190 300 162",
        "M110 90 Q 210 100 300 96",
        "M95 250 Q 210 220 300 184",
        "M140 170 Q 220 160 300 140",
        "M130 40 Q 220 56 300 52",
      ].map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#FFF8F2" strokeWidth="1.5" opacity="0.4" strokeDasharray="2 6" strokeLinecap="round" />
      ))}
      {[52, 74, 96, 118, 140, 162, 184].map((y, i) => (
        <rect key={i} x="300" y={y - 5} width={i % 2 === 0 ? 64 : 46} height="10" rx="5" fill="#FFF8F2" opacity="0.9" />
      ))}
    </svg>
  )
}

export default function LoginPage() {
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
      // Start a fresh document navigation after the server has issued the session
      // cookie. This prevents the app router from reusing an anonymous prefetch.
      window.location.replace(data.redirectTo || "/dashboard")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-[100dvh] bg-oat text-ink-body lg:grid-cols-[minmax(0,1.04fr)_minmax(480px,0.96fr)]">
      <section
        className="relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex xl:p-16"
        style={{ background: "linear-gradient(145deg, #17212B 0%, #23313E 64%, #293A46 100%)" }}
      >
        <div aria-hidden className="surface-grid absolute inset-0 opacity-20" />
        <div aria-hidden className="absolute -right-44 top-1/4 h-[430px] w-[430px] rounded-full bg-terra/30 blur-3xl" />
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark className="h-10 w-10" />
          <span className="font-display text-2xl text-white">Vaakya</span>
        </Link>

        <div className="relative max-w-xl">
          <ConnectionGraphic />
          <p className="mt-7 text-[11px] font-extrabold uppercase tracking-[0.16em] text-peach">Reviewer workspace</p>
          <h1 className="mt-4 text-4xl leading-[1.08] text-white xl:text-[3.25rem]">
            Review with context. Decide with <em className="text-peach">care.</em>
          </h1>
          <p className="mt-5 max-w-lg text-[15px] leading-7 text-[#C7D0D7]">
            Caregiver narratives, screening guidance, and review history stay together in one focused clinical workspace.
          </p>
          <ul className="mt-9 grid gap-4 text-sm font-semibold text-[#D7DEE4] sm:grid-cols-2">
            <li className="flex items-center gap-2"><CheckCircle2 size={15} className="text-peach" />Explainable observations</li>
            <li className="flex items-center gap-2"><CheckCircle2 size={15} className="text-peach" />Role-based access</li>
            <li className="flex items-center gap-2"><CheckCircle2 size={15} className="text-peach" />Human review history</li>
            <li className="flex items-center gap-2"><CheckCircle2 size={15} className="text-peach" />Clinical review only</li>
          </ul>
        </div>

        <p className="relative mt-10 max-w-lg text-xs leading-5 text-[#A9B5BE]">
          Access is limited to authorized clinicians, researchers, and administrators.
        </p>
      </section>

      <section className="flex min-h-[100dvh] items-center justify-center bg-oat px-5 py-8 sm:px-10 sm:py-10">
        <div className="panel w-full max-w-[480px] p-6 sm:p-9">
          <div className="mb-10 lg:hidden">
            <Link href="/" className="flex items-center gap-2.5">
              <BrandMark className="h-10 w-10" />
              <span className="font-display text-2xl text-espresso">Vaakya</span>
            </Link>
          </div>

          <div className="mb-8">
            <p className="eyebrow">Reviewer workspace</p>
            <h2 className="mt-4 font-display text-[2.1rem] text-espresso">Welcome back</h2>
            <p className="mt-2 text-sm leading-6 text-taupe">
              Sign in with your authorized clinician, researcher, or administrator account.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            <label className="block">
              <span className="field-label">Email</span>
              <span className="field relative px-0">
                <Mail size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-taupe-light" aria-hidden="true" />
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-full w-full rounded-[10px] bg-transparent px-12 text-sm text-espresso outline-none"
                  aria-invalid={Boolean(error) || undefined}
                  aria-describedby={error ? "login-error" : undefined}
                  required
                />
              </span>
            </label>

            <label className="block">
              <span className="flex items-center justify-between">
                <span className="field-label">Password</span>
                <Link href="/forgot-password" className="text-xs font-bold text-terra-deep hover:underline">
                  Forgot password?
                </Link>
              </span>
              <PasswordInput
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
                required
                ariaInvalid={Boolean(error)}
                ariaDescribedBy={error ? "login-error" : undefined}
                icon={<LockKeyhole size={16} className="shrink-0 text-taupe-light" />}
                wrapperClassName="field relative px-0"
                inputClassName="h-full w-full rounded-[10px] bg-transparent py-0 pl-12 pr-12 text-sm text-espresso outline-none"
                toggleClassName="absolute right-1.5 top-1/2 -translate-y-1/2 text-taupe transition hover:text-terra-deep"
              />
            </label>

            {error && <p id="login-error" className="note-danger" role="alert">{error}</p>}

            <button type="submit" disabled={loading} className="btn-primary h-[52px] w-full text-base">
              {loading ? "Opening workspace..." : "Sign in"}
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-line-faint pt-6">
            <Link href="/" className="link-quiet">
              Back to home
            </Link>
            <Link href="/sysa" className="link-quiet">
              Administrator sign in
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
