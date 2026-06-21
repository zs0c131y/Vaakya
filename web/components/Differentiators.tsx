"use client"

import { motion } from "framer-motion"
import { ArrowRight, Brain, Globe2, LockKeyhole, MessageCircleHeart, Microscope, Stethoscope } from "lucide-react"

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
    copy: "Every response carries structured rationale reviewable during clinical follow-up.",
  },
  {
    icon: Globe2,
    title: "India-context language awareness",
    copy: "Designed around multilingual and code-switched caregiver speech patterns across all regions.",
  },
  {
    icon: LockKeyhole,
    title: "Privacy-centric architecture",
    copy: "Data handling is minimized and aligned with healthcare-grade governance principles.",
  },
  {
    icon: Stethoscope,
    title: "Validation-oriented roadmap",
    copy: "Built for pilot rigor and medical collaboration before any broad deployment.",
  },
]

export default function Differentiators() {
  return (
    <section id="differentiators" className="py-24 sm:py-28">
      <div className="section-shell">
        <div className="grid gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          {/* Left sticky label */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5 }}
            className="lg:sticky lg:top-28"
          >
            <span className="section-kicker">Why Vaakya</span>
            <h2 className="section-title mt-4">
              Designed for trust,
              <span className="block text-brand"> not just prediction.</span>
            </h2>
            <p className="section-lead">
              Every design decision traces back to whether it makes the system more trustworthy for caregivers
              and more useful for clinicians.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:flex-col">
              <a href="/explore" className="btn-primary gap-2">
                Try the Assistant
                <ArrowRight size={16} />
              </a>
              <a href="#partnership" className="btn-secondary">
                Partner With Us
              </a>
            </div>
          </motion.div>

          {/* Right: 2-column feature grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            {differentiators.map((item, index) => {
              const Icon = item.icon
              return (
                <motion.article
                  key={item.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.4, delay: (index % 2) * 0.07 }}
                  className="panel-soft group p-5 sm:p-6"
                >
                  <div
                    className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full text-brand transition-all duration-200 group-hover:scale-105 group-hover:bg-brand group-hover:text-white"
                    style={{ background: "rgba(14,107,100,0.09)" }}
                  >
                    <Icon size={19} />
                  </div>
                  <h3 className="text-xl leading-snug text-ink-strong">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-body">{item.copy}</p>
                </motion.article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
