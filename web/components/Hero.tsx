"use client"

import { motion } from "framer-motion"
import { ArrowRight, AudioLines, Mic, ShieldCheck, Sparkles } from "lucide-react"

const chatMessages = [
  {
    role: "caregiver" as const,
    text: "He plays alone for long periods, repeats the same phrases, and gets very upset whenever his daily routine changes.",
  },
  {
    role: "ai" as const,
    text: "Based on what you've described, I'm noting possible indicators under ISAA Social Interaction and Repetitive Behavior domains. This is preliminary — a clinician review is the necessary next step.",
    tags: ["ISAA #7", "ISAA #17", "ISAA #30"],
  },
]

const trustMetrics = [
  { value: "6", label: "ISAA Domains" },
  { value: "40+", label: "Behavioral Items" },
  { value: "100%", label: "Explainable Output" },
]

export default function Hero() {
  return (
    <section className="relative min-h-screen overflow-hidden" style={{ background: "#0b1120" }}>
      {/* Ambient glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-40 left-1/3 h-[900px] w-[900px] -translate-x-1/2 rounded-full opacity-30"
          style={{ background: "radial-gradient(circle, rgba(14,107,100,0.5) 0%, transparent 65%)" }}
        />
        <div
          className="absolute right-0 top-1/2 h-[600px] w-[600px] -translate-y-1/2 rounded-full opacity-20"
          style={{ background: "radial-gradient(circle, rgba(180,93,34,0.4) 0%, transparent 65%)" }}
        />
        <div
          className="absolute bottom-0 left-1/4 h-[400px] w-[400px] rounded-full opacity-15"
          style={{ background: "radial-gradient(circle, rgba(34,201,181,0.3) 0%, transparent 70%)" }}
        />
      </div>

      {/* Subtle grid pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      <div className="section-shell relative flex min-h-screen flex-col justify-center pb-16 pt-28 sm:pt-32 lg:pb-20">
        {/* Top badge */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8 flex lg:justify-start"
        >
          <span className="section-kicker-dark">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Early Support Intelligence · Research Preview
          </span>
        </motion.div>

        <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Left: Headline + CTA */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08 }}
          >
            <h1 className="text-[clamp(2.8rem,6.5vw,5rem)] leading-[1.02] tracking-tight text-white">
              Helping caregivers
              <em className="text-gradient-hero block"> speak.</em>
              Helping children
              <em className="text-gradient-hero block"> be heard.</em>
            </h1>

            <p className="mt-7 max-w-lg text-[15px] leading-7 sm:text-base" style={{ color: "rgba(148,163,184,0.9)" }}>
              Vaakya converts natural caregiver descriptions into structured ISAA-aligned observations —
              giving families and clinicians a transparent, explainable first layer of screening support.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/explore" className="btn-hero-primary gap-2">
                Try the Assistant
                <ArrowRight size={16} />
              </a>
              <a href="#how-it-works" className="btn-hero-secondary">
                See the Methodology
              </a>
            </div>

            {/* Stats row */}
            <div className="mt-10 grid grid-cols-3 gap-3">
              {trustMetrics.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl p-4"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  <div
                    className="font-display text-2xl leading-none"
                    style={{ color: "#fff" }}
                  >
                    {item.value}
                  </div>
                  <div
                    className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.15em]"
                    style={{ color: "rgba(100,116,139,0.9)" }}
                  >
                    {item.label}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right: Chat preview card */}
          <motion.div
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.65, delay: 0.2 }}
            className="relative"
          >
            {/* Glow behind card */}
            <div
              className="pointer-events-none absolute inset-4 -z-10 rounded-3xl blur-3xl"
              style={{ background: "rgba(14,107,100,0.2)" }}
            />

            <div
              className="rounded-3xl p-5 sm:p-6"
              style={{
                background: "rgba(15,22,41,0.7)",
                border: "1px solid rgba(255,255,255,0.1)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
              }}
            >
              {/* Card header */}
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="grid h-9 w-9 place-items-center rounded-full"
                    style={{ background: "linear-gradient(135deg, #0e6b64 0%, #22c9b5 100%)" }}
                  >
                    <Mic size={15} className="text-white" />
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-white">Vaakya Assistant</p>
                    <p className="text-[11px] font-medium text-emerald-400">● Live session</p>
                  </div>
                </div>
                <span
                  className="rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                  style={{
                    background: "rgba(180,93,34,0.15)",
                    border: "1px solid rgba(180,93,34,0.22)",
                    color: "#fbbf24",
                  }}
                >
                  Preview
                </span>
              </div>

              {/* Messages */}
              <div className="space-y-4">
                {chatMessages.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.55 + i * 0.35 }}
                  >
                    {msg.role === "caregiver" ? (
                      <div className="flex gap-3">
                        <div
                          className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white"
                          style={{ background: "rgba(255,255,255,0.12)" }}
                        >
                          C
                        </div>
                        <div
                          className="min-w-0 rounded-2xl rounded-tl-none px-4 py-3"
                          style={{
                            background: "rgba(255,255,255,0.06)",
                            border: "1px solid rgba(255,255,255,0.08)",
                          }}
                        >
                          <p
                            className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                            style={{ color: "rgba(100,116,139,0.8)" }}
                          >
                            Caregiver
                          </p>
                          <p className="text-sm leading-6" style={{ color: "rgba(203,213,225,0.9)" }}>
                            {msg.text}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-3">
                        <div
                          className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full"
                          style={{ background: "linear-gradient(135deg, #0e6b64 0%, #22c9b5 100%)" }}
                        >
                          <Sparkles size={12} className="text-white" />
                        </div>
                        <div
                          className="min-w-0 rounded-2xl rounded-tl-none px-4 py-3"
                          style={{
                            background: "rgba(14,107,100,0.12)",
                            border: "1px solid rgba(14,107,100,0.22)",
                          }}
                        >
                          <p
                            className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                            style={{ color: "#34d399" }}
                          >
                            Vaakya
                          </p>
                          <p className="text-sm leading-6" style={{ color: "rgba(203,213,225,0.9)" }}>
                            {msg.text}
                          </p>
                          {msg.tags && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {msg.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                  style={{
                                    background: "rgba(14,107,100,0.22)",
                                    border: "1px solid rgba(14,107,100,0.35)",
                                    color: "#6ee7b7",
                                  }}
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>

              {/* Input bar */}
              <div
                className="mt-5 flex items-center gap-2.5 rounded-xl px-3 py-2.5"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                <AudioLines size={14} style={{ color: "#34d399" }} />
                <p className="text-[12px]" style={{ color: "rgba(100,116,139,0.8)" }}>
                  Voice input supported · DSM-5 & ISAA aligned
                </p>
              </div>

              {/* Trust badges */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  { icon: ShieldCheck, label: "Safety-first" },
                  { icon: Sparkles, label: "Explainable" },
                  { icon: AudioLines, label: "Speech-native" },
                ].map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-medium"
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.06)",
                      color: "rgba(100,116,139,0.8)",
                    }}
                  >
                    <Icon size={12} style={{ color: "#34d399", flexShrink: 0 }} />
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Bottom fade into light sections */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
        style={{ background: "linear-gradient(to bottom, transparent 0%, #0b1120 100%)" }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16"
        style={{ background: "linear-gradient(to bottom, transparent 0%, var(--bg-canvas) 100%)" }}
      />
    </section>
  )
}
