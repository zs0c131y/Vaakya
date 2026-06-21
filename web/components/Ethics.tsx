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
    text: "Caregiver consent and ethics oversight are operating prerequisites, not post-processing steps.",
  },
]

export default function Ethics() {
  return (
    <section
      id="ethics"
      className="py-24 sm:py-28"
      style={{ background: "color-mix(in srgb, var(--bg-canvas) 70%, var(--bg-muted) 30%)" }}
    >
      <div className="section-shell">
        <div className="grid gap-8 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
          {/* Left sticky panel */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5 }}
            className="panel p-6 sm:p-8 lg:sticky lg:top-28 lg:h-fit"
          >
            <span className="section-kicker">Ethics & Safety</span>
            <h2 className="section-title mt-5">
              Clinical responsibility
              <span className="block text-brand"> is the product surface.</span>
            </h2>
            <p className="section-lead mt-4 max-w-md">
              In pediatric behavioral screening, trust is not a feature to add later. It must be visible in
              every interaction — from prompt design to disclosure language.
            </p>

            {/* Disclaimer box */}
            <div
              className="mt-6 rounded-2xl p-5"
              style={{
                background: "rgba(214,107,100,0.07)",
                border: "1px solid rgba(214,107,100,0.18)",
              }}
            >
              <p className="text-sm leading-6 text-ink-strong">
                <span className="font-semibold" style={{ color: "#c0392b" }}>Disclaimer:</span>{" "}
                Vaakya provides preliminary, explainable guidance only. Clinical consultation remains essential
                for any formal ASD evaluation.
              </p>
            </div>

            {/* Operating principle */}
            <div
              className="mt-4 flex items-start gap-3 rounded-2xl p-4"
              style={{ background: "rgba(14,107,100,0.06)", border: "1px solid rgba(14,107,100,0.14)" }}
            >
              <BadgeCheck size={18} className="mt-0.5 shrink-0 text-brand" />
              <p className="text-sm leading-6 text-ink-body">
                <span className="font-semibold text-ink-strong">Operating principle:</span> clarity over confidence.
                The assistant prioritizes understandable reasoning, explicit uncertainty, and safe next-step guidance.
              </p>
            </div>
          </motion.div>

          {/* Right: Safeguard cards */}
          <div className="grid gap-4">
            {safeguards.map((item, index) => {
              const Icon = item.icon
              return (
                <motion.article
                  key={item.title}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.4, delay: index * 0.08 }}
                  className="panel-soft group p-5 sm:p-6"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-brand transition-all group-hover:bg-brand group-hover:text-white"
                      style={{ background: "rgba(14,107,100,0.09)" }}
                    >
                      <Icon size={18} />
                    </div>
                    <div>
                      <h3 className="text-xl text-ink-strong">{item.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-ink-body">{item.text}</p>
                    </div>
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
