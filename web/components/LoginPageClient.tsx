"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { FormEvent, useEffect, useState } from "react"
import { ArrowRight, LockKeyhole, Mail } from "lucide-react"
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
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    router.prefetch("/dashboard")
    router.prefetch("/change-password")
  }, [router])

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
      router.replace(data.redirectTo || "/dashboard")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-[100dvh] bg-card text-ink-body lg:grid-cols-[minmax(0,1fr)_minmax(460px,0.78fr)]">
      <section
        className="relative hidden flex-col justify-between overflow-hidden p-10 text-[#FFF8F2] lg:flex"
        style={{ background: "linear-gradient(160deg, #F5B98C 0%, #E08B5C 40%, #D26941 75%, #B5502D 100%)" }}
      >
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark className="h-10 w-10" />
          <span className="font-display text-2xl">Vaakya</span>
        </Link>

        <div className="max-w-lg">
          <ConnectionGraphic />
          <h1 className="mt-8 text-4xl leading-[1.12] text-[#FFF8F2] sm:text-[2.7rem]">
            Where a caregiver&apos;s story becomes structured evidence.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-7 text-[#FFF8F2]/85">
            Triage indicators, screening scores, and shared records — organized for clinician-led review,
            never automated diagnosis.
          </p>
        </div>

        <blockquote className="max-w-md border-l-2 border-[#FFF8F2]/40 pl-4">
          <p className="text-sm italic leading-6 text-[#FFF8F2]/90">
            &ldquo;Our mission is simple: make the first conversation count, so no early signal sits
            undocumented.&rdquo;
          </p>
          <cite className="mt-2 block text-xs font-bold not-italic text-[#FFF8F2]/70">— The Vaakya research team</cite>
        </blockquote>
      </section>

      <section className="flex min-h-[100dvh] items-center justify-center bg-card px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden">
            <Link href="/" className="flex items-center gap-2.5">
              <BrandMark className="h-10 w-10" />
              <span className="font-display text-2xl text-espresso">Vaakya</span>
            </Link>
          </div>

          <div className="mb-9">
            <p className="eyebrow">Clinician & partner portal</p>
            <h2 className="mt-4 font-display text-[2.1rem] text-espresso">Welcome back</h2>
            <p className="mt-2 text-sm leading-6 text-taupe">
              For clinicians and research reviewers with a Vaakya account.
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
                icon={<LockKeyhole size={16} className="shrink-0 text-taupe-light" />}
                wrapperClassName="field relative px-0"
                inputClassName="h-full w-full rounded-[10px] bg-transparent py-0 pl-12 pr-12 text-sm text-espresso outline-none"
                toggleClassName="absolute right-4 top-1/2 -translate-y-1/2 text-taupe-light transition hover:text-terra-deep"
              />
            </label>

            {error && <p className="note-danger">{error}</p>}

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
