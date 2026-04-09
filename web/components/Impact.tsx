"use client"

import { motion } from "framer-motion"
import { ArrowUpRight, BookOpenText, ClockArrowUp, Globe, Users } from "lucide-react"

const impactTracks = [
  {
    icon: ClockArrowUp,
    title: "Shorter time to first structured assessment",
    text: "Voice-first intake can reduce waiting friction and move families to formal evaluation pathways earlier.",
    tag: "Clinical velocity",
  },
  {
    icon: Users,
    title: "Higher caregiver participation",
    text: "Conversational input lowers form fatigue, helping families share richer context in less time.",
    tag: "Access",
  },
  {
    icon: Globe,
    title: "India-context screening evidence",
    text: "Structured outputs aligned to local language realities can strengthen population-relevant ASD research.",
    tag: "Research value",
  },
  {
    icon: BookOpenText,
    title: "Translation to policy and practice",
    text: "Pilot evidence can support publication, clinical protocol design, and public-health integration.",
    tag: "System impact",
  },
]

const stats = [
  { value: "6", label: "ISAA domains operationalized" },
  { value: "40", label: "Behavioral indicators mapped" },
  { value: "1", label: "Conversation to explainable output" },
]

export default function Impact() {
  return (
    <section id="impact" className="py-20 sm:py-24">
      <div className="section-shell">
        <div className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-120px" }}
            transition={{ duration: 0.45 }}
            className="panel p-5 sm:p-7 lg:sticky lg:top-28 lg:h-fit"
          >
            <span className="section-kicker">Impact Outlook</span>
            <h2 className="mt-4 text-3xl leading-[1.08] text-ink-strong sm:text-4xl lg:text-[2.8rem]">
              Earlier Signals,
              <span className="block text-brand">Earlier Support</span>
            </h2>
            <p className="mt-4 max-w-xl text-[15px] leading-7 text-ink-body sm:text-base">
              The practical goal is simple: reduce delay between caregiver concern and clinically meaningful next steps.
              Vaakya focuses on that first-mile gap where time is often lost.
            </p>

            <a href="#partnership" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand transition hover:text-brand-deep">
              Build pilots with us
              <ArrowUpRight size={16} />
            </a>
          </motion.div>

          <div className="space-y-4">
            {impactTracks.map((item, index) => {
              const Icon = item.icon
              return (
                <motion.article
                  key={item.title}
                  initial={{ opacity: 0, x: 22 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.36, delay: index * 0.06 }}
                  className="panel-soft p-5 sm:p-5"
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-brand shadow-soft">
                        <Icon size={15} />
                      </span>
                      {item.tag}
                    </span>
                    <span className="text-xs font-semibold text-ink-muted">0{index + 1}</span>
                  </div>
                  <h3 className="text-[1.5rem] leading-tight text-ink-strong">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-body">{item.text}</p>
                </motion.article>
              )
            })}

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: 0.25 }}
              className="panel grid gap-3 p-4 sm:grid-cols-3 sm:p-5"
            >
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-xl border bg-white/70 px-4 py-3" style={{ borderColor: "var(--line-soft)" }}>
                  <p className="font-display text-3xl leading-none text-ink-strong">{stat.value}</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.12em] text-ink-muted">{stat.label}</p>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}
