"use client"

import { motion } from "framer-motion"
import { Database, Eye, KeyRound, Lock, Scale, ShieldCheck, UserCheck } from "lucide-react"

const safeguards = [
  {
    icon: UserCheck,
    title: "Consent before capture",
    text: "The chat page requires consent before research records are collected for classifier development.",
  },
  {
    icon: Database,
    title: "Training-data clarity",
    text: "Users are told that structured records may be used to train future screening classifiers.",
  },
  {
    icon: Lock,
    title: "Encryption roadmap",
    text: "Production storage should encrypt records at rest and in transit, with managed keys.",
  },
  {
    icon: KeyRound,
    title: "RBAC roadmap",
    text: "Clinician, researcher, admin, and auditor roles should have separate access boundaries.",
  },
  {
    icon: Eye,
    title: "Auditability",
    text: "Every extraction should remain traceable to source statements and reviewable by humans.",
  },
  {
    icon: Scale,
    title: "Bias review",
    text: "Validation must compare performance across language, region, age, and demographic slices.",
  },
]

export default function Ethics() {
  return (
    <section id="ethics" className="py-20 sm:py-24">
      <div className="section-shell">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.45 }}
          className="mb-10"
        >
          <span className="section-kicker">Consent and governance</span>
          <div className="mt-5 grid gap-5 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <h2 className="section-title">Privacy needs to be visible before the first message.</h2>
            <p className="text-[15px] leading-7 text-ink-body">
              The prototype now states what is collected and why. Encryption, RBAC, retention policy, and audit
              controls are named as production requirements rather than implied guarantees.
            </p>
          </div>
        </motion.div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {safeguards.map((item, index) => {
            const Icon = item.icon
            return (
              <motion.article
                key={item.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.34, delay: index * 0.04 }}
                className="surface-quiet p-5 sm:p-6"
              >
                <div className="mb-5 flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand/10 text-brand">
                    <Icon size={18} />
                  </span>
                  <ShieldCheck size={16} className="text-[var(--ok)]" />
                </div>
                <h3 className="text-2xl text-ink-strong">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-ink-body">{item.text}</p>
              </motion.article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
