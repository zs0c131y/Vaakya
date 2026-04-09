"use client"

import { motion } from "framer-motion"
import { AudioLines, ClipboardCheck, Compass, FileScan, Sparkles, Waypoints } from "lucide-react"

const steps = [
  {
    title: "Natural caregiver narration",
    detail: "Families describe behavior in their own words without checkboxes or rigid forms.",
    icon: AudioLines,
  },
  {
    title: "Speech to text normalization",
    detail: "Voice input is transcribed and cleaned for multilingual conversational patterns.",
    icon: FileScan,
  },
  {
    title: "ISAA item mapping",
    detail: "Behavioral phrases are mapped against specific ISAA domains and item-level indicators.",
    icon: Waypoints,
  },
  {
    title: "Risk-pattern synthesis",
    detail: "Signals are grouped into an explainable summary designed for clinician handoff.",
    icon: ClipboardCheck,
  },
  {
    title: "Transparent assistant response",
    detail: "The system returns plain-language reasoning and next-step guidance, not diagnostic claims.",
    icon: Sparkles,
  },
  {
    title: "Referral-ready output",
    detail: "Caregivers receive actionable follow-up suggestions for formal clinical evaluation pathways.",
    icon: Compass,
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 sm:py-24">
      <div className="section-shell">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-120px" }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <span className="section-kicker">Method</span>
          <h2 className="section-title mt-4 max-w-3xl">
            A Six-Step Screening Workflow,
            <span className="block text-brand">Built for Explainability at Every Layer</span>
          </h2>
          <p className="section-lead">
            The pipeline is intentionally constrained around transparency and clinical context,
            so every output remains auditable by both caregivers and professionals.
          </p>
        </motion.div>

        <div className="relative">
          <div className="absolute left-5 top-4 hidden h-[calc(100%-2rem)] w-px lg:block" style={{ background: "var(--line-soft)" }} />
          <div className="grid gap-4">
            {steps.map((step, index) => {
              const Icon = step.icon
              return (
                <motion.article
                  key={step.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-70px" }}
                  transition={{ duration: 0.4, delay: index * 0.06 }}
                  className="panel relative grid gap-4 p-5 sm:grid-cols-[auto_1fr_auto] sm:items-start sm:p-6"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white lg:translate-x-[-4px]">
                    {String(index + 1).padStart(2, "0")}
                  </div>
                  <div>
                    <h3 className="text-2xl text-ink-strong">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-ink-body sm:text-base">{step.detail}</p>
                  </div>
                  <div className="hidden h-11 w-11 items-center justify-center rounded-full bg-white text-brand shadow-soft sm:inline-flex">
                    <Icon size={18} />
                  </div>
                </motion.article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
