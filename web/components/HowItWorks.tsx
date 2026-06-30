"use client"

import { motion } from "framer-motion"
import { AudioLines, Bot, Database, FileText, MessagesSquare, Stethoscope } from "lucide-react"

const workflow = [
  {
    icon: MessagesSquare,
    title: "Conversation",
    text: "Caregivers type or speak naturally. The assistant asks one focused follow-up at a time.",
    status: "Live",
  },
  {
    icon: AudioLines,
    title: "Transcription",
    text: "Recorded audio is transcribed before being sent through the same chat and extraction path.",
    status: "Live",
  },
  {
    icon: Bot,
    title: "Behavior extraction",
    text: "A structured prompt extracts domains, quotes, red flags, missing information, and confidence.",
    status: "Live",
  },
  {
    icon: FileText,
    title: "Heuristic scoring",
    text: "The assistant summarizes captured concerns into clear, reviewable screening guidance.",
    status: "Active",
  },
  {
    icon: Database,
    title: "Training record",
    text: "With consent, screening records support ongoing model improvement and clinical validation.",
    status: "Active",
  },
  {
    icon: Stethoscope,
    title: "Clinical handoff",
    text: "The goal is a clinician-readable summary, not an automated diagnosis or severity claim.",
    status: "Clinical",
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 sm:py-24">
      <div className="section-shell">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.45 }}
          className="mb-10"
        >
          <span className="section-kicker">Workflow</span>
          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_0.7fr] lg:items-end">
            <h2 className="section-title max-w-3xl">A screening workspace with explicit status at each step.</h2>
            <p className="text-[15px] leading-7 text-ink-body">
              The interface keeps the experience clear for caregivers while preserving structured evidence
              for review and improvement.
            </p>
          </div>
        </motion.div>

        <div className="surface overflow-hidden">
          <div className="grid md:grid-cols-2 xl:grid-cols-3">
            {workflow.map((step, index) => {
              const Icon = step.icon
              return (
                <motion.article
                  key={step.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.35, delay: index * 0.04 }}
                  className="border-b border-black/10 p-6 md:border-r xl:min-h-[230px]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand/10 text-brand">
                      <Icon size={19} />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-black ${
                        step.status === "Live" || step.status === "Active"
                          ? "bg-emerald-50 text-[var(--ok)]"
                          : step.status === "Clinical"
                            ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {step.status}
                    </span>
                  </div>
                  <p className="mt-8 text-xs font-black text-ink-muted">0{index + 1}</p>
                  <h3 className="mt-2 text-2xl text-ink-strong">{step.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-ink-body">{step.text}</p>
                </motion.article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
