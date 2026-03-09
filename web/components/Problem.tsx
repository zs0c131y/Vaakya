"use client"

import { motion } from "framer-motion"
import { AlertTriangle, Clock3, Languages, MapPinned } from "lucide-react"

const problemCards = [
  {
    icon: Clock3,
    value: "2-3 hours",
    title: "Traditional screening sessions",
    description: "Current assessments often require long appointments and specialist scheduling that many families cannot access quickly.",
  },
  {
    icon: MapPinned,
    value: "Limited",
    title: "Specialist density outside metros",
    description: "Tier-2 and tier-3 regions frequently have delayed access to pediatric neurodevelopment expertise.",
  },
  {
    icon: Languages,
    value: "22+",
    title: "Languages and code-switch realities",
    description: "Caregiver narratives shift across languages, while many tools remain optimized for narrow speech patterns.",
  },
  {
    icon: AlertTriangle,
    value: "Low",
    title: "Interpretability in current tools",
    description: "A result without reasoning is hard to trust, especially in pediatric mental health screening contexts.",
  },
]

export default function Problem() {
  return (
    <section id="problem" className="pb-24 pt-8 sm:pb-28">
      <div className="section-shell">
        <div className="panel p-6 sm:p-10 lg:p-12">
          <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr]">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-120px" }}
              transition={{ duration: 0.5 }}
              className="lg:pr-8"
            >
              <span className="section-kicker">Current Gap</span>
              <h2 className="section-title mt-5 max-w-xl">
                Families Notice Early,
                <span className="block text-signal">Systems Respond Late</span>
              </h2>
              <p className="section-lead max-w-xl">
                Parents often report concerns early, but the path to structured evaluation can be slow,
                language-fragile, and difficult to interpret. Vaakya addresses this first-mile bottleneck.
              </p>
              <div className="mt-8 rounded-2xl border p-5" style={{ borderColor: "var(--line-soft)", background: "rgba(180, 93, 34, 0.08)" }}>
                <p className="text-sm leading-6 text-ink-strong">
                  Objective: shorten time-to-structured-observation while maintaining transparency and
                  clinician-aligned language.
                </p>
              </div>
            </motion.div>

            <div className="grid gap-4 sm:grid-cols-2">
              {problemCards.map((card, index) => {
                const Icon = card.icon
                return (
                  <motion.article
                    key={card.title}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{ duration: 0.45, delay: index * 0.08 }}
                    className="panel-soft p-5"
                  >
                    <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand shadow-soft">
                      <Icon size={18} />
                    </div>
                    <div className="font-display text-2xl text-ink-strong">{card.value}</div>
                    <h3 className="mt-2 text-sm font-semibold uppercase tracking-[0.12em] text-ink-muted">{card.title}</h3>
                    <p className="mt-3 text-sm leading-6 text-ink-body">{card.description}</p>
                  </motion.article>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
