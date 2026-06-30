"use client"

import { motion } from "framer-motion"
import { BarChart3, BookOpenText, CheckCircle2, FlaskConical, UsersRound } from "lucide-react"

const milestones = [
  "Consent-based prototype sessions",
  "Clinician-labeled records",
  "Classifier training and calibration",
  "Bias, safety, and usability validation",
]

export default function Impact() {
  return (
    <section id="impact" className="py-20 sm:py-24">
      <div className="section-shell">
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.45 }}
            className="surface p-6 sm:p-8 lg:p-10"
          >
            <span className="section-kicker">Research path</span>
            <h2 className="section-title mt-5">From useful intake tool to validated screening model.</h2>
            <p className="section-lead">
              The near-term value is organized observation. The research value comes later, after consented
              records are reviewed, labeled, tested, and validated against clinical instruments.
            </p>

            <div className="mt-8 grid gap-3">
              {milestones.map((item, index) => (
                <motion.div
                  key={item}
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.06 }}
                  className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white/60 px-4 py-3"
                >
                  <CheckCircle2 size={17} className="text-brand" />
                  <span className="text-sm font-bold text-ink-strong">{item}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="grid gap-3 sm:grid-cols-2"
          >
            {[
              { icon: UsersRound, value: "Caregivers", label: "Lower-friction narrative capture" },
              { icon: BookOpenText, value: "Clinicians", label: "Reviewable behavior summaries" },
              { icon: FlaskConical, value: "Researchers", label: "Weak-label data pipeline" },
              { icon: BarChart3, value: "Future model", label: "Classifier only after validation" },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div key={item.value} className="surface-quiet p-6">
                  <Icon size={20} className="text-brand" />
                  <h3 className="mt-6 text-2xl text-ink-strong">{item.value}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-body">{item.label}</p>
                </div>
              )
            })}
          </motion.div>
        </div>
      </div>
    </section>
  )
}
