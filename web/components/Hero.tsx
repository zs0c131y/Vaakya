"use client"

import { motion } from "framer-motion"
import { ArrowRight, Heart, Mic, ShieldCheck } from "lucide-react"

function WarmIllustration() {
  return (
    <svg viewBox="0 0 520 470" role="img" aria-label="Abstract illustration of a caregiver and child together" className="h-auto w-full">
      {/* Soft background blobs */}
      <path
        d="M96 250c-30-72 12-166 96-192s194 6 226 78-4 170-84 206-208-20-238-92z"
        fill="#FADCBF"
        opacity="0.55"
      />
      <path
        d="M170 300c-16-46 16-104 68-120s118 8 136 54-12 106-64 126-124-14-140-60z"
        fill="#F6D8C4"
        opacity="0.8"
      />
      {/* Caregiver: abstract rounded figure */}
      <circle cx="228" cy="182" r="42" fill="#D26941" />
      <path d="M150 342c0-64 36-104 78-104s78 40 78 104v22H150v-22z" fill="#D26941" />
      {/* Child: smaller figure leaning in */}
      <circle cx="330" cy="238" r="28" fill="#2D2422" />
      <path d="M282 356c0-46 22-80 48-80s48 34 48 80v8h-96v-8z" fill="#2D2422" />
      {/* Connection arc between them */}
      <path d="M262 210q44-38 66 8" fill="none" stroke="#B5502D" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 12" />
      {/* Ground line */}
      <path d="M120 372q140 26 292 0" fill="none" stroke="#E9E0D4" strokeWidth="10" strokeLinecap="round" />
      {/* Small warm sun */}
      <circle cx="416" cy="108" r="22" fill="#FADCBF" />
      <circle cx="416" cy="108" r="12" fill="#D26941" opacity="0.85" />
    </svg>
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
    <section className="relative overflow-hidden pb-12 pt-32 sm:pb-14 sm:pt-40">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full opacity-60 blur-3xl"
        style={{ background: "radial-gradient(circle, #FADCBF 0%, rgba(250,220,191,0) 70%)" }}
      />
      <div className="shell">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="eyebrow">Voice-first ASD screening support</p>

            <h1 className="mt-6 max-w-2xl text-[2.6rem] leading-[1.08] sm:text-6xl">
              Turn your observations into <em>understanding</em>.
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-taupe-dark">
              An explainable bridge between a parent&apos;s worry and a professional&apos;s evaluation. Talk
              naturally about what you&apos;ve noticed — Vaakya turns it into structured notes a clinician can
              actually use.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a href="/explore" className="btn-primary h-[52px] px-7 text-base">
                Start a screening chat
                <ArrowRight size={17} />
              </a>
              <a href={isAuthenticated ? dashboardHref : "/login"} className="btn-secondary h-[52px] px-7 text-base">
                {isAuthenticated ? "Open dashboard" : "Clinician & partner login"}
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
              {[
                { icon: ShieldCheck, text: "Not a diagnosis — screening support only" },
                { icon: Mic, text: "Speak or type, in your own words" },
                { icon: Heart, text: "Consent-led & private" },
              ].map((item) => (
                <span key={item.text} className="inline-flex items-center gap-2 text-sm font-semibold text-taupe">
                  <item.icon size={15} className="text-terra" />
                  {item.text}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="relative mx-auto w-full max-w-lg"
          >
            <WarmIllustration />

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="panel absolute -left-2 bottom-6 max-w-[240px] p-4 sm:-left-6"
            >
              <p className="text-[11px] font-bold uppercase tracking-wide text-taupe-light">Caregiver</p>
              <p className="mt-1 text-sm leading-6 text-ink-body">
                &ldquo;He repeats cartoon lines and gets upset when routines change...&rdquo;
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.75 }}
              className="panel-peach absolute -right-2 top-8 max-w-[230px] p-4 sm:-right-4"
            >
              <p className="text-[11px] font-bold uppercase tracking-wide text-terra-deep">Vaakya noted</p>
              <p className="mt-1 text-sm leading-6 text-ink-body">
                Speech repetition · routine sensitivity — organized for your pediatrician.
              </p>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
