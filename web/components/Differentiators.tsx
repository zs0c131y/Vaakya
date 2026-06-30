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
    title: "Structured behind the scenes",
    copy: "The system tracks age, context, domains, red flags, and missing details as the chat develops.",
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
    title: "Research capture",
    copy: "Structured records are shaped for later clinician labeling and classifier training.",
  },
  {
    icon: LockKeyhole,
    title: "Governance roadmap",
    copy: "Encryption, RBAC, retention limits, and audit trails are treated as production requirements.",
  },
]

export default function Differentiators() {
  return (
    <section id="differentiators" className="py-20 sm:py-24">
      <div className="section-shell">
        <div className="surface-dark overflow-hidden">
          <div className="grid gap-0 lg:grid-cols-[0.9fr_1.1fr]">
            <motion.div
              initial={{ opacity: 0, x: -22 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.48 }}
              className="p-6 text-white sm:p-8 lg:p-10"
            >
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-emerald-200">
                Product stance
              </span>
              <h2 className="mt-5 max-w-xl text-4xl leading-tight text-white sm:text-5xl">
                Trust comes from showing the boundary, not hiding it.
              </h2>
              <p className="mt-5 max-w-lg text-[15px] leading-7 text-slate-300">
                Vaakya should feel modern, but never overconfident. The UI makes data capture, uncertainty,
                and clinician review visible in the same place where the user chats.
              </p>
              <a href="/explore" className="mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-black text-slate-950 transition hover:bg-emerald-50">
                Try the assistant
                <ArrowRight size={15} />
              </a>
            </motion.div>

            <div className="grid border-t border-white/10 sm:grid-cols-2 lg:border-l lg:border-t-0">
              {principles.map((item, index) => {
                const Icon = item.icon
                return (
                  <motion.article
                    key={item.title}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{ duration: 0.35, delay: index * 0.04 }}
                    className="border-b border-white/10 p-5 sm:p-6"
                  >
                    <Icon size={19} className="text-emerald-300" />
                    <h3 className="mt-5 text-xl text-white">{item.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-400">{item.copy}</p>
                  </motion.article>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
