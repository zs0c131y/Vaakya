"use client"

import { motion } from "framer-motion"
import {
  ArrowRight,
  AudioLines,
  Check,
  ClipboardCheck,
  FileCheck2,
  LockKeyhole,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react"
import BrandMark from "@/components/BrandMark"

const assurances = [
  { icon: AudioLines, title: "Speak or type", text: "However it comes out" },
  { icon: MessageSquareText, title: "Your words first", text: "What you saw is the starting point" },
  { icon: FileCheck2, title: "Notes you can trace", text: "See what each point came from" },
  { icon: Stethoscope, title: "A clinician confirms", text: "Take the result to one" },
]

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[580px] lg:ml-auto">
      <div aria-hidden className="absolute -inset-8 rounded-full bg-peach/50 blur-3xl" />
      <div className="glass-panel relative overflow-hidden border-white/90">
        <div className="flex items-center justify-between border-b border-line-faint bg-white/75 px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-8 w-8" />
            <div>
              <p className="text-xs font-extrabold text-espresso">Private screening session</p>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] font-bold text-sage">
                <LockKeyhole size={10} />
                Consent recorded
              </p>
            </div>
          </div>
          <span className="rounded-full bg-sage-wash px-2.5 py-1 text-[10px] font-extrabold text-sage">In progress</span>
        </div>

        <div className="space-y-4 bg-[linear-gradient(180deg,#FBFCFD_0%,#F6F7F8_100%)] p-4 sm:p-6">
          <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-md border border-line bg-white px-4 py-3 shadow-sm sm:max-w-[78%]">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-taupe-light">Caregiver</p>
            <p className="mt-1 text-[13px] leading-5 text-espresso sm:text-sm sm:leading-6">
              He repeats lines from cartoons and becomes very upset when his routine changes.
            </p>
          </div>

          <div className="max-w-[94%] rounded-2xl rounded-tl-md border border-line-faint bg-peach-light px-4 py-3.5 sm:max-w-[84%]">
            <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-terra-deep">
              <Sparkles size={12} />
              Vaakya
            </div>
            <p className="mt-2 text-[13px] leading-5 text-ink-body sm:text-sm sm:leading-6">
              I&apos;ve organized that into two observations that may be useful to discuss with your child&apos;s clinician.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="stamp bg-white text-terra-deep">Speech repetition</span>
              <span className="stamp bg-white text-terra-deep">Routine sensitivity</span>
            </div>
          </div>

          <div className="rounded-[18px] border border-line-faint bg-white p-4 shadow-[0_14px_34px_-26px_rgba(23,33,43,.42)] sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-xs font-extrabold text-espresso">
                  <ClipboardCheck size={15} className="text-sage" />
                  Clinician-ready summary
                </p>
                <p className="mt-1 text-[11px] leading-5 text-taupe">Built only from the observations shared in this session.</p>
              </div>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sage-wash text-sage">
                <Check size={14} strokeWidth={3} />
              </span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl bg-oat px-3 py-2.5">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-taupe-light">What was noticed</p>
                <p className="mt-1 text-[11px] font-bold leading-4 text-espresso">Patterns grouped by area</p>
              </div>
              <div className="rounded-xl bg-oat px-3 py-2.5">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-taupe-light">Suggested next step</p>
                <p className="mt-1 text-[11px] font-bold leading-4 text-espresso">Discuss with a clinician</p>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}

export default function Hero({
  isAuthenticated = false,
  dashboardHref = "/dashboard",
}: {
  isAuthenticated?: boolean
  dashboardHref?: string
}) {
  return (
    <section className="relative overflow-hidden pb-12 pt-32 sm:pb-16 sm:pt-40 lg:pb-20 lg:pt-44">
      <div aria-hidden className="surface-grid pointer-events-none absolute inset-x-0 top-0 h-[560px] opacity-70" />
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-peach/40 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -left-64 top-80 h-[460px] w-[460px] rounded-full bg-sage-wash/70 blur-3xl" />

      <div className="shell relative">
        <div className="grid items-center gap-12 lg:grid-cols-[0.93fr_1.07fr] lg:gap-10 xl:gap-16">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="inline-flex items-center gap-2 rounded-full border border-terra/15 bg-white/75 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-terra-deep shadow-sm backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-terra" />
              For families and care teams
            </p>

            <h1 className="mt-7 max-w-2xl text-[2.75rem] leading-[1.03] sm:text-[3.8rem] lg:text-[4.1rem] xl:text-[4.55rem]">
              Say what you&apos;ve noticed. <em>We&apos;ll help you organise it.</em>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-taupe-dark sm:text-lg sm:leading-8">
              Tell us about your child the way you would tell a friend. Vaakya listens, asks a few questions,
              and tells you what it sees, with a summary to bring to a clinician.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="/explore" className="btn-primary h-[52px] px-7 text-[15px]">
                Start talking
                <ArrowRight size={17} />
              </a>
              <a href={isAuthenticated ? dashboardHref : "/login"} className="btn-secondary h-[52px] px-7 text-[15px]">
                {isAuthenticated ? "Open reviewer workspace" : "Reviewer sign in"}
              </a>
            </div>

            <div className="mt-7 flex items-start gap-2.5 text-xs font-semibold leading-5 text-taupe">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-sage" />
              <p>Bring the result to a clinician to confirm it and plan next steps.</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.58, delay: 0.1 }}
          >
            <ProductPreview />
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.32 }}
          className="mt-14 grid overflow-hidden rounded-[20px] border border-line-faint bg-white/70 shadow-[0_18px_50px_-38px_rgba(23,33,43,.45)] backdrop-blur sm:grid-cols-2 lg:mt-20 lg:grid-cols-4"
        >
          {assurances.map((item, index) => (
            <div key={item.title} className={`flex items-center gap-3 px-4 py-4 sm:px-5 ${index > 0 ? "border-t border-line-faint" : ""} ${index === 1 ? "sm:border-l sm:border-t-0" : ""} ${index === 2 ? "sm:border-l-0 sm:border-t lg:border-l lg:border-t-0" : ""} ${index === 3 ? "sm:border-l sm:border-t lg:border-t-0" : ""}`}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-oat text-terra-deep"><item.icon size={16} /></span>
              <div><p className="text-xs font-extrabold text-espresso">{item.title}</p><p className="mt-0.5 text-[11px] text-taupe">{item.text}</p></div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
