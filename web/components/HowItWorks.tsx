"use client"

import { motion } from "framer-motion"
import { AudioLines, ClipboardCheck, Compass, FileScan, Sparkles, Waypoints } from "lucide-react"

const steps = [
  {
    icon: AudioLines,
    title: "Natural caregiver narration",
    detail: "Families describe behavior in their own words — no checkboxes, no rigid forms.",
    color: "rgba(14,107,100,0.1)",
    iconColor: "var(--brand)",
  },
  {
    icon: FileScan,
    title: "Speech-to-text normalization",
    detail: "Voice input is transcribed and cleaned to handle multilingual and conversational patterns.",
    color: "rgba(14,107,100,0.1)",
    iconColor: "var(--brand)",
  },
  {
    icon: Waypoints,
    title: "ISAA item mapping",
    detail: "Behavioral phrases are mapped against specific ISAA domains and item-level indicators.",
    color: "rgba(14,107,100,0.1)",
    iconColor: "var(--brand)",
  },
  {
    icon: ClipboardCheck,
    title: "Risk-pattern synthesis",
    detail: "Signals are grouped into an explainable summary designed for clinician handoff.",
    color: "rgba(14,107,100,0.1)",
    iconColor: "var(--brand)",
  },
  {
    icon: Sparkles,
    title: "Transparent assistant response",
    detail: "The system returns plain-language reasoning and next-step guidance — not diagnostic claims.",
    color: "rgba(14,107,100,0.1)",
    iconColor: "var(--brand)",
  },
  {
    icon: Compass,
    title: "Referral-ready output",
    detail: "Caregivers receive actionable follow-up suggestions for formal clinical evaluation pathways.",
    color: "rgba(14,107,100,0.1)",
    iconColor: "var(--brand)",
  },
]

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="py-24 sm:py-28"
      style={{ background: "color-mix(in srgb, var(--bg-canvas) 70%, var(--bg-muted) 30%)" }}
    >
      <div className="section-shell">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.5 }}
          className="mb-14"
        >
          <span className="section-kicker">Method</span>
          <h2 className="section-title mt-4 max-w-3xl">
            Six-step screening workflow,
            <span className="block text-brand"> built for explainability at every layer.</span>
          </h2>
          <p className="section-lead max-w-2xl">
            Every stage is intentionally constrained around transparency and clinical context — so each output
            remains auditable by both caregivers and professionals.
          </p>
        </motion.div>

        {/* 3-column step grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon
            return (
              <motion.article
                key={step.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.42, delay: (index % 3) * 0.07 }}
                className="panel-soft group flex flex-col gap-4 p-6"
              >
                {/* Step number + icon row */}
                <div className="flex items-center justify-between">
                  <div className="step-number">{String(index + 1).padStart(2, "0")}</div>
                  <div
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-brand transition-all group-hover:bg-brand group-hover:text-white"
                    style={{ background: step.color }}
                  >
                    <Icon size={17} />
                  </div>
                </div>

                <div>
                  <h3 className="text-xl leading-snug text-ink-strong">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-body">{step.detail}</p>
                </div>

                {/* Connector hint for non-last items */}
                {index < steps.length - 1 && (
                  <div
                    className="hidden h-px w-full lg:block"
                    style={{ background: "var(--line-soft)" }}
                    aria-hidden
                  />
                )}
              </motion.article>
            )
          })}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, delay: 0.2 }}
          className="mt-8 flex items-center justify-center"
        >
          <a href="/explore" className="btn-primary gap-2">
            Experience the full pipeline
            <Sparkles size={15} />
          </a>
        </motion.div>
      </div>
    </section>
  )
}
