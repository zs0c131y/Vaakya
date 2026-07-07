import Link from "next/link"
import { ArrowRight, Home, Search } from "lucide-react"

export default function NotFound() {
  return (
    <main className="relative flex min-h-[100dvh] items-center overflow-hidden bg-oat">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full opacity-70 blur-3xl"
        style={{ background: "radial-gradient(circle, #FADCBF 0%, rgba(250,220,191,0) 70%)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-48 -left-32 h-[420px] w-[420px] rounded-full opacity-50 blur-3xl"
        style={{ background: "radial-gradient(circle, #F6D8C4 0%, rgba(246,216,196,0) 70%)" }}
      />

      <div className="shell relative py-16">
        <Link href="/" className="mb-14 inline-flex items-center gap-2.5 transition hover:opacity-80">
          <span className="grid h-10 w-10 place-items-center rounded-el bg-terra font-display text-lg font-semibold text-[#FFF8F2]">
            V
          </span>
          <span className="font-display text-2xl text-espresso">Vaakya</span>
        </Link>

        <div className="max-w-2xl">
          <p className="eyebrow">
            <Search size={13} className="mr-1 inline -translate-y-px" />
            Error 404 · Page not found
          </p>
          <h1 className="mt-6 text-5xl leading-[1.06] sm:text-6xl">
            We couldn&apos;t find <em>this page</em>.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-taupe-dark">
            The link may be outdated, mistyped, or moved. You can return home or start a fresh caregiver
            screening — your next step is still clear.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/explore" className="btn-primary h-[52px] px-7 text-base">
              Start screening
              <ArrowRight size={16} />
            </Link>
            <Link href="/" className="btn-secondary h-[52px] px-7 text-base">
              <Home size={15} />
              Back home
            </Link>
          </div>

          <div className="mt-14 grid max-w-md gap-4 sm:grid-cols-2">
            <div className="panel p-5">
              <p className="text-sm font-extrabold text-espresso">Screening only</p>
              <p className="mt-1 text-xs leading-5 text-taupe">Vaakya supports observation, not diagnosis.</p>
            </div>
            <div className="panel p-5">
              <p className="text-sm font-extrabold text-espresso">Start again</p>
              <p className="mt-1 text-xs leading-5 text-taupe">Begin a new screening whenever you&apos;re ready.</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
