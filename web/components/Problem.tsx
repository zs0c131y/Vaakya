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
    <section id="problem" className="py-14 sm:py-20">
      <div className="shell">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.45 }}
            className="lg:sticky lg:top-28"
          >
            <p className="eyebrow">Why Vaakya exists</p>
            <h2 className="section-title">
              The first conversation is where useful evidence is usually <em>lost</em>.
            </h2>
            <p className="section-lead">
              Vaakya is designed around intake quality: fewer forms, more careful listening, and an explicit
              boundary that the system supports screening preparation, not diagnosis.
            </p>
          </motion.div>

          <div className="grid gap-4 sm:grid-cols-2">
            {realities.map((item, index) => (
              <motion.article
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-70px" }}
                transition={{ duration: 0.35, delay: index * 0.06 }}
                className="panel p-6 sm:p-7"
              >
                <span className="grid h-11 w-11 place-items-center rounded-el bg-peach-light text-terra">
                  <item.icon size={19} />
                </span>
                <h3 className="mt-5 text-[1.3rem]">{item.title}</h3>
                <p className="mt-2.5 text-sm leading-6 text-taupe-dark">{item.text}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
