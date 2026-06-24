import Link from "next/link"
import { ArrowRight, Home, MessageCircleHeart, Search, ShieldCheck } from "lucide-react"

export default function NotFound() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0b1120] text-white">
      <div className="absolute inset-0 opacity-30">
        <div className="absolute left-[-12rem] top-[-10rem] h-96 w-96 rounded-full bg-[#0e6b64] blur-3xl" />
        <div className="absolute bottom-[-14rem] right-[-8rem] h-[28rem] w-[28rem] rounded-full bg-[#22c9b5] blur-3xl" />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.08)_1px,transparent_0)] bg-[length:24px_24px]" />

      <section className="section-shell relative flex min-h-screen items-center py-12">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1fr_0.86fr]">
          <div className="max-w-2xl">
            <Link href="/" className="mb-10 inline-flex items-center gap-2.5 transition hover:opacity-80">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-[#0e6b64] to-[#22c9b5] text-sm font-bold text-white">
                V
              </div>
              <span className="font-display text-2xl leading-none tracking-tight text-white">Vaakya</span>
            </Link>

            <div className="section-kicker-dark mb-6">
              <Search size={13} />
              Page not found
            </div>

            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.28em] text-[#6ee7b7]">404</p>
            <h1 className="max-w-xl font-display text-5xl leading-[0.96] text-white sm:text-6xl lg:text-7xl">
              This page wandered off the screening path.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              The link may be outdated, mistyped, or moved. You can return home or start a fresh caregiver screening.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/explore" className="btn-hero-primary gap-2">
                Start screening
                <ArrowRight size={16} />
              </Link>
              <Link href="/" className="btn-hero-secondary gap-2">
                <Home size={16} />
                Back home
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="panel-dark p-5 sm:p-6">
              <div className="rounded-[22px] border border-white/10 bg-white/[0.04] p-4">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-2xl bg-[#0e6b64]/30 text-[#6ee7b7]">
                      <MessageCircleHeart size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">Vaakya check-in</p>
                      <p className="text-xs text-slate-400">Route recovery</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-[#22c9b5]/20 bg-[#22c9b5]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6ee7b7]">
                    Safe
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="max-w-[82%] rounded-2xl rounded-tl-sm border border-white/10 bg-white px-4 py-3 text-sm leading-6 text-slate-700">
                    I could not find that page, but your next step is still clear.
                  </div>
                  <div className="ml-auto max-w-[76%] rounded-2xl rounded-tr-sm bg-gradient-to-br from-[#0e6b64] to-[#0a5550] px-4 py-3 text-sm leading-6 text-white">
                    Take me back to the screening flow.
                  </div>
                  <div className="max-w-[86%] rounded-2xl rounded-tl-sm border border-white/10 bg-white px-4 py-3 text-sm leading-6 text-slate-700">
                    Done. Start fresh, describe what you have noticed, and Vaakya will help organize it.
                  </div>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="panel-dark-soft p-4">
                  <ShieldCheck className="mb-3 text-[#6ee7b7]" size={18} />
                  <p className="text-sm font-semibold text-white">Screening only</p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">Vaakya supports observation, not diagnosis.</p>
                </div>
                <div className="panel-dark-soft p-4">
                  <Search className="mb-3 text-[#6ee7b7]" size={18} />
                  <p className="text-sm font-semibold text-white">Fresh route</p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">A new screening opens cleanly each time.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
