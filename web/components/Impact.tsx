"use client"

import { motion } from "framer-motion"
import { ArrowRight, BookOpenText, ClockArrowUp, Globe, Users } from "lucide-react"

const impactTracks = [
  {
    icon: ClockArrowUp,
    tag: "Clinical velocity",
    num: "01",
    title: "Shorter time to first structured assessment",
    text: "Voice-first intake reduces friction and moves families toward formal evaluation pathways earlier.",
  },
  {
    icon: Users,
    tag: "Access",
    num: "02",
    title: "Higher caregiver participation",
    text: "Conversational input lowers form fatigue, helping families share richer context in less time.",
  },
  {
    icon: Globe,
    tag: "Research value",
    num: "03",
    title: "India-context screening evidence",
    text: "Structured outputs aligned to local language realities can strengthen population-relevant ASD research.",
  },
  {
    icon: BookOpenText,
    tag: "System impact",
    num: "04",
    title: "Translation to policy and practice",
    text: "Pilot evidence can support publication, clinical protocol design, and public-health integration.",
  },
]

const bigStats = [
  { value: "6", label: "ISAA domains operationalized" },
  { value: "40", label: "Behavioral indicators mapped" },
  { value: "1", label: "Conversation → explainable output" },
]

export default function Impact() {
  return (
    <section id="impact" className="py-24 sm:py-28">
      <div className="section-shell">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.5 }}
          className="mb-14"
        >
          <span className="section-kicker">Impact Outlook</span>
          <div className="mt-5 grid items-end gap-4 lg:grid-cols-[1fr_auto]">
            <h2 className="section-title max-w-xl">
              Earlier signals,
              <span className="block text-brand"> earlier support.</span>
            </h2>
            <a
              href="#partnership"
              className="inline-flex items-center gap-2 pb-1 text-sm font-semibold text-brand transition hover:text-brand-deep"
            >
              Build pilots with us <ArrowRight size={15} />
            </a>
          </div>
          <p className="section-lead mt-4">
            The practical goal is simple — reduce delay between caregiver concern and clinically meaningful next
            steps. Vaakya focuses on that first-mile gap where time is too often lost.
          </p>
        </motion.div>

        <div className="grid gap-6 lg:grid-cols-[1fr_0.55fr] lg:items-start">
          {/* Left: Impact tracks */}
          <div className="grid gap-4 sm:grid-cols-2">
            {impactTracks.map((item, index) => {
              const Icon = item.icon
              return (
                <motion.article
                  key={item.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.4, delay: index * 0.07 }}
                  className="panel-soft group p-5 sm:p-6"
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="tag">
                      <Icon size={11} />
                      {item.tag}
                    </span>
                    <span className="font-display text-sm text-ink-muted">{item.num}</span>
                  </div>
                  <h3 className="text-[1.35rem] leading-snug text-ink-strong">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-body">{item.text}</p>
                </motion.article>
              )
            })}
          </div>

          {/* Right: Big numbers panel */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="panel overflow-hidden lg:sticky lg:top-28"
          >
            {/* Dark header */}
            <div
              className="px-6 py-6"
              style={{ background: "#0b1120" }}
            >
              <p
                className="text-[11px] font-semibold uppercase tracking-[0.18em]"
                style={{ color: "rgba(100,116,139,0.8)" }}
              >
                By the numbers
              </p>
              <p
                className="mt-2 text-2xl leading-snug font-display"
                style={{ color: "#fff" }}
              >
                Current research
                <br />
                implementation scope
              </p>
            </div>

            {/* Stats */}
            <div className="divide-y" style={{ borderColor: "var(--line-soft)" }}>
              {bigStats.map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, x: 14 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: 0.2 + i * 0.08 }}
                  className="px-6 py-5"
                >
                  <div className="font-display text-[3rem] leading-none text-ink-strong">{stat.value}</div>
                  <p className="mt-1.5 text-xs font-semibold uppercase tracking-[0.13em] text-ink-muted">
                    {stat.label}
                  </p>
                </motion.div>
              ))}
            </div>

            <div className="px-6 pb-6 pt-4">
              <a href="/explore" className="btn-primary w-full gap-2">
                Try the Assistant
                <ArrowRight size={15} />
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
