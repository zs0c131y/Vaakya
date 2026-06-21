"use client"

import { motion } from "framer-motion"
import { AlertTriangle, Clock3, Languages, MapPinned } from "lucide-react"

const gaps = [
  {
    icon: Clock3,
    stat: "2–3 hrs",
    title: "Per screening session",
    description:
      "Current assessments require long specialist appointments many families cannot quickly access.",
  },
  {
    icon: MapPinned,
    stat: "Limited",
    title: "Specialist density outside metros",
    description:
      "Tier-2 and tier-3 regions face significant delays in pediatric neurodevelopment expertise.",
  },
  {
    icon: Languages,
    stat: "22+",
    title: "Languages & code-switch realities",
    description:
      "Caregiver narratives shift across languages while most tools remain optimized for narrow speech patterns.",
  },
  {
    icon: AlertTriangle,
    stat: "Low",
    title: "Interpretability in current tools",
    description:
      "Results without reasoning are hard to trust — especially in pediatric mental health contexts.",
  },
]

export default function Problem() {
  return (
    <section id="problem" className="pb-24 pt-16 sm:pb-28 sm:pt-20">
      <div className="section-shell">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <span className="section-kicker">The Gap</span>
          <div className="mt-5 grid items-end gap-4 lg:grid-cols-[1fr_auto]">
            <h2 className="section-title max-w-xl">
              Families notice early.
              <span className="block text-signal"> Systems respond late.</span>
            </h2>
            <p className="max-w-xs pb-1 text-[15px] leading-7 text-ink-body">
              Vaakya targets the first-mile bottleneck between concern and structured evaluation.
            </p>
          </div>
        </motion.div>

        {/* Main panel */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="panel overflow-hidden"
        >
          {/* Objective bar */}
          <div
            className="border-b px-6 py-5 sm:px-8"
            style={{
              borderColor: "var(--line-soft)",
              background: "rgba(14,107,100,0.05)",
            }}
          >
            <p className="text-sm leading-6 text-ink-strong">
              <span className="font-semibold text-brand">Objective —</span> shorten time-to-structured-observation
              while maintaining transparency and clinician-aligned language across diverse caregiver contexts.
            </p>
          </div>

          {/* Stats grid */}
          <div
            className="grid divide-x divide-y sm:grid-cols-2 lg:grid-cols-4"
            style={{ borderColor: "var(--line-soft)" }}
          >
            {gaps.map((item, index) => {
              const Icon = item.icon
              return (
                <motion.article
                  key={item.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.4, delay: index * 0.07 }}
                  className="group p-6 sm:p-7 transition-colors hover:bg-brand/[0.03]"
                >
                  <div
                    className="mb-5 inline-flex h-10 w-10 items-center justify-center rounded-full text-brand transition-all group-hover:bg-brand group-hover:text-white group-hover:shadow-md"
                    style={{ background: "rgba(14,107,100,0.09)" }}
                  >
                    <Icon size={18} />
                  </div>
                  <div className="font-display text-[2.4rem] leading-none text-ink-strong">{item.stat}</div>
                  <h3 className="mt-2 text-xs font-semibold uppercase tracking-[0.13em] text-ink-muted">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-ink-body">{item.description}</p>
                </motion.article>
              )
            })}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
