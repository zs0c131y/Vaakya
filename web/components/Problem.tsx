"use client"

import { motion } from "framer-motion"
import { Clock3, FileQuestion, Languages, Route } from "lucide-react"

const realities = [
  {
    icon: FileQuestion,
    title: "Unstructured concern",
    text: "Parents often arrive with scattered observations: speech, routines, sleep, school, sensory reactions.",
  },
  {
    icon: Clock3,
    title: "Delayed triage",
    text: "Specialist access is uneven, so early signals can sit undocumented until an appointment is available.",
  },
  {
    icon: Languages,
    title: "Language context",
    text: "Indian caregiver speech is naturally multilingual and code-switched, which standard forms rarely capture.",
  },
  {
    icon: Route,
    title: "No clear next step",
    text: "Families need practical guidance without being alarmed or falsely reassured by an automated system.",
  },
]

export default function Problem() {
  return (
    <section id="problem" className="py-20 sm:py-24">
      <div className="section-shell">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.45 }}
            className="lg:sticky lg:top-28"
          >
            <span className="section-kicker">The practical gap</span>
            <h2 className="section-title mt-5">
              The first conversation is where useful evidence is usually lost.
            </h2>
            <p className="section-lead">
              Vaakya is designed around intake quality: fewer forms, more careful listening, and an explicit
              boundary that the system supports screening preparation, not diagnosis.
            </p>
          </motion.div>

          <div className="grid gap-3 sm:grid-cols-2">
            {realities.map((item, index) => {
              const Icon = item.icon
              return (
                <motion.article
                  key={item.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-70px" }}
                  transition={{ duration: 0.38, delay: index * 0.06 }}
                  className="surface-quiet p-5 sm:p-6"
                >
                  <div className="mb-6 flex items-center justify-between">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand/10 text-brand">
                      <Icon size={18} />
                    </span>
                    <span className="text-xs font-black text-ink-muted">0{index + 1}</span>
                  </div>
                  <h3 className="text-2xl text-ink-strong">{item.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-ink-body">{item.text}</p>
                </motion.article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
