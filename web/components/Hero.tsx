"use client"

import { motion } from "framer-motion"
import {
  ArrowRight,
  AudioLines,
  CheckCircle2,
  ClipboardList,
  LockKeyhole,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react"

const insightRows = [
  { label: "Age context", value: "3 years 8 months", tone: "neutral" },
  { label: "Captured domains", value: "Language, routines, sensory", tone: "brand" },
  { label: "Current guidance", value: "Developmental check", tone: "accent" },
]

const conversation = [
  {
    who: "Caregiver",
    text: "He repeats cartoon lines, avoids eye contact with visitors, and gets very upset if we take a different route home.",
  },
  {
    who: "Vaakya",
    text: "I’m noting speech repetition, social-communication concerns, and strong routine sensitivity. This is not a diagnosis, but it is enough to organize for a pediatrician or developmental specialist.",
  },
]

export default function Hero() {
  return (
    <section className="relative overflow-hidden pb-20 pt-32 sm:pb-24 sm:pt-36">
      <div className="section-shell">
        <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr]">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            <div className="mb-6 flex flex-wrap gap-2">
              <span className="section-kicker">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" />
                Voice-first ASD screening research
              </span>
              <span className="chip">
                <LockKeyhole size={13} className="text-[var(--clinical)]" />
                Consent-led data capture
              </span>
            </div>

            <h1 className="max-w-4xl text-5xl leading-[0.98] text-ink-strong sm:text-6xl lg:text-7xl">
              A calmer way to turn caregiver concerns into structured clinical notes.
            </h1>

            <p className="mt-7 max-w-2xl text-lg leading-8 text-ink-body">
              Vaakya helps parents describe what they are noticing, then converts the conversation into
              domain-level evidence, red flags, and a private research record that improves screening quality.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="/explore" className="btn-primary">
                Start a private screening chat
                <ArrowRight size={16} />
              </a>
              <a href="#ethics" className="btn-secondary">
                Review data policy
                <ShieldCheck size={16} />
              </a>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                ["Preliminary", "Not a diagnosis"],
                ["Structured", "Six screening domains"],
                ["Consent-led", "Private research records"],
              ].map(([title, detail]) => (
                <div key={title} className="surface-quiet px-4 py-3">
                  <p className="text-sm font-bold text-ink-strong">{title}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{detail}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="relative"
          >
            <div className="surface overflow-hidden">
              <div className="border-b border-black/10 bg-[#101828] px-5 py-4 text-white sm:px-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10">
                      <MessageCircle size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold">Live intake preview</p>
                      <p className="text-xs text-slate-400">Conversation → structured record</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                    Human review needed
                  </span>
                </div>
              </div>

              <div className="grid gap-0 lg:grid-cols-[1fr_0.8fr]">
                <div className="border-b border-black/10 p-5 sm:p-6 lg:border-b-0 lg:border-r">
                  <div className="space-y-4">
                    {conversation.map((message, index) => (
                      <motion.div
                        key={message.who}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.45 + index * 0.18 }}
                        className={message.who === "Caregiver" ? "pr-8" : "pl-8"}
                      >
                        <div
                          className={`rounded-2xl px-4 py-3 ${
                            message.who === "Caregiver"
                              ? "rounded-tl-md bg-[#f0eee7]"
                              : "rounded-tr-md bg-[var(--brand)] text-white"
                          }`}
                        >
                          <p className={`text-[11px] font-black uppercase ${message.who === "Caregiver" ? "text-ink-muted" : "text-white/70"}`}>
                            {message.who}
                          </p>
                          <p className="mt-1 text-sm leading-6">{message.text}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center gap-2 rounded-2xl border border-black/10 bg-white/70 px-3 py-2.5">
                    <AudioLines size={16} className="text-brand" />
                    <span className="text-sm text-ink-muted">Voice, typing, and transcript capture supported</span>
                  </div>
                </div>

                <div className="bg-[#fffaf0] p-5 sm:p-6">
                  <div className="mb-5 flex items-center gap-2">
                    <ClipboardList size={17} className="text-brand" />
                    <p className="text-sm font-black text-ink-strong">Structured output</p>
                  </div>

                  <div className="space-y-3">
                    {insightRows.map((row) => (
                      <div key={row.label} className="rounded-2xl border border-black/10 bg-white/70 p-3">
                        <p className="text-[11px] font-bold uppercase text-ink-muted">{row.label}</p>
                        <p
                          className={`mt-1 text-sm font-bold ${
                            row.tone === "brand"
                              ? "text-brand"
                              : row.tone === "accent"
                                ? "text-[var(--accent)]"
                                : "text-ink-strong"
                          }`}
                        >
                          {row.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 rounded-2xl border border-emerald-700/15 bg-emerald-50 px-4 py-3">
                    <div className="flex gap-2">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--ok)]" />
                      <p className="text-sm leading-6 text-ink-body">
                        Data use is disclosed before chat, with privacy, retention, and access-control
                        responsibilities built into the workflow.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.85 }}
              className="absolute -bottom-6 left-6 right-6 rounded-2xl border border-black/10 bg-[#fffdf8] p-4 shadow-panel"
            >
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Sparkles size={16} />
                </div>
                <p className="text-sm leading-6 text-ink-body">
                  Vaakya supports screening preparation and clinician handoff. Clinical diagnosis remains outside scope.
                </p>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
