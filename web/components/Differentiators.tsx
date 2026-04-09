"use client"

import { motion } from "framer-motion"
import { Brain, Globe2, LockKeyhole, MessageCircleHeart, Microscope, Stethoscope } from "lucide-react"

const differentiators = [
  {
    icon: MessageCircleHeart,
    title: "Conversation-first input",
    copy: "Caregivers describe what they observe naturally, reducing form fatigue and improving context richness.",
  },
  {
    icon: Brain,
    title: "Item-level mapping",
    copy: "Outputs point to specific behavioral indicators instead of opaque category labels.",
  },
  {
    icon: Microscope,
    title: "Explainability as default",
    copy: "Every response carries structured rationale that can be reviewed during clinical follow-up.",
  },
  {
    icon: Globe2,
    title: "India-context language awareness",
    copy: "Designed around multilingual and code-switched caregiver speech patterns.",
  },
  {
    icon: LockKeyhole,
    title: "Privacy-centric architecture",
    copy: "Data handling is minimized and aligned with healthcare-grade governance principles.",
  },
  {
    icon: Stethoscope,
    title: "Validation-oriented roadmap",
    copy: "Built for pilot rigor and medical collaboration before broad deployment.",
  },
]

export default function Differentiators() {
  return (
    <section id="differentiators" className="py-20 sm:py-24">
      <div className="section-shell">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-120px" }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <span className="section-kicker">Why Vaakya</span>
          <h2 className="section-title mt-4 max-w-3xl">
            Designed for Trust,
            <span className="block text-brand">Not Just Prediction</span>
          </h2>
        </motion.div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {differentiators.map((item, index) => {
            const Icon = item.icon
            return (
              <motion.article
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.4, delay: index * 0.06 }}
                className="panel-soft p-5 sm:p-5"
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand shadow-soft">
                  <Icon size={18} />
                </div>
                <h3 className="mt-4 text-2xl text-ink-strong">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-body">{item.copy}</p>
              </motion.article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
