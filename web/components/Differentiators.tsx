"use client"

import { motion } from "framer-motion"
import { ArrowRight, ClipboardCheck, LockKeyhole, MessageSquareText, Radar, ShieldAlert, Workflow } from "lucide-react"

const principles = [
  {
    icon: MessageSquareText,
    title: "Natural intake first",
    copy: "The caregiver does not need to know clinical terminology before starting.",
  },
  {
    icon: Workflow,
    title: "Guided with care",
    copy: "Vaakya asks gentle follow-up questions to better understand what you are seeing day to day.",
  },
  {
    icon: ShieldAlert,
    title: "Bounded guidance",
    copy: "Responses avoid diagnosis and focus on what to observe, document, and discuss with a clinician.",
  },
  {
    icon: Radar,
    title: "Red-flag sensitive",
    copy: "Regression, safety risk, and major impairment are surfaced as prompt clinical attention signals.",
  },
  {
    icon: ClipboardCheck,
    title: "Improving with care",
    copy: "With permission, reviewed information can help us make screening support more useful for families.",
  },
  {
    icon: LockKeyhole,
    title: "Private by design",
    copy: "We are clear about who can access information and why, so families can feel informed and supported.",
  },
]

export default function Differentiators() {
  return (
    <section id="differentiators" className="py-14 sm:py-20">
      <div className="shell">
        <div className="panel-night overflow-hidden rounded-card">
          <div className="grid gap-0 lg:grid-cols-[0.9fr_1.1fr]">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.45 }}
              className="p-8 text-peach-light sm:p-10 lg:p-12"
            >
              <p className="eyebrow text-peach">Our product stance</p>
              <h2 className="mt-5 max-w-xl text-[2rem] leading-[1.12] text-[#FFF8F2] sm:text-[2.5rem]">
                Trust comes from <em className="text-peach">showing the boundary</em>, not hiding it.
              </h2>
              <p className="mt-5 max-w-lg text-[15px] leading-7 text-[#CFC2BA]">
                Vaakya should feel modern, but never overconfident. It helps you understand what has been shared,
                what remains unclear, and when a clinician’s guidance is important.
              </p>
              <a
                href="/explore"
                className="mt-8 inline-flex h-12 items-center gap-2 rounded-el bg-peach px-6 text-sm font-bold text-espresso transition hover:bg-peach-light"
              >
                Try the assistant
                <ArrowRight size={15} />
              </a>
            </motion.div>

            <div className="grid gap-px bg-[rgba(255,248,242,0.08)] sm:grid-cols-2">
              {principles.map((item, index) => (
                <motion.article
                  key={item.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.3, delay: index * 0.04 }}
                  className="bg-espresso p-6 sm:p-7"
                >
                  <item.icon size={20} className="text-peach" />
                  <h3 className="mt-4 text-lg font-semibold text-[#FFF8F2]" style={{ fontFamily: "var(--font-sans)" }}>
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#B4A79F]">{item.copy}</p>
                </motion.article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
