"use client"

import { motion } from "framer-motion"
import { BadgeCheck, Lock, Scale, Shield, UserCheck } from "lucide-react"

const safeguards = [
  {
    icon: Shield,
    title: "Screening aid boundary",
    text: "Vaakya supports observation structuring and does not replace diagnostic clinical assessment.",
  },
  {
    icon: Lock,
    title: "Data minimization",
    text: "Collection and retention are scoped to what is necessary for screening-oriented guidance workflows.",
  },
  {
    icon: Scale,
    title: "Bias monitoring",
    text: "Model quality is reviewed across language and demographic slices to reduce uneven performance.",
  },
  {
    icon: UserCheck,
    title: "Consent-led operation",
    text: "Caregiver consent and ethics oversight are treated as operating prerequisites, not post-processing steps.",
  },
]

export default function Ethics() {
  return (
    <section id="ethics" className="py-24 sm:py-28">
      <div className="section-shell">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-120px" }}
            transition={{ duration: 0.5 }}
            className="panel p-6 sm:p-8 lg:sticky lg:top-28 lg:h-fit"
          >
            <span className="section-kicker">Ethics and Safety</span>
            <h2 className="section-title mt-5 text-[clamp(2.2rem,5vw,3.6rem)]">
              Clinical Responsibility
              <span className="block text-brand">Is the Product Surface</span>
            </h2>
            <p className="section-lead mt-4 max-w-lg">
              In pediatric behavioral screening, trust is not a feature to add later. It has to be visible
              in every interaction, from prompt design to disclosure language.
            </p>

            <div className="mt-6 rounded-2xl border p-4" style={{ borderColor: "var(--line-soft)", background: "rgba(214, 107, 100, 0.06)" }}>
              <p className="text-sm leading-6 text-ink-strong">
                <span className="font-semibold">Disclaimer:</span> Vaakya provides preliminary, explainable guidance.
                Clinical consultation remains essential for formal ASD evaluation.
              </p>
            </div>
          </motion.div>

          <div className="grid gap-4">
            {safeguards.map((item, index) => {
              const Icon = item.icon
              return (
                <motion.article
                  key={item.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-70px" }}
                  transition={{ duration: 0.4, delay: index * 0.07 }}
                  className="panel-soft p-5 sm:p-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="mt-1 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand shadow-soft">
                      <Icon size={18} />
                    </div>
                    <div>
                      <h3 className="text-2xl text-ink-strong">{item.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-ink-body">{item.text}</p>
                    </div>
                  </div>
                </motion.article>
              )
            })}

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: 0.3 }}
              className="panel flex items-center gap-3 p-5"
            >
              <BadgeCheck className="text-brand" size={18} />
              <p className="text-sm leading-6 text-ink-body">
                Operating principle: clarity over confidence. The assistant prioritizes understandable reasoning,
                explicit uncertainty, and safe next-step guidance.
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}
