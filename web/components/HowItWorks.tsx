"use client"

import { motion } from "framer-motion"
import { ClipboardList, Mic, NotebookPen } from "lucide-react"

const steps = [
  {
    icon: Mic,
    step: "Step 1",
    title: "Talk to Vaakya",
    text: "Speak naturally about what you observe — no forms, no clinical terms needed. Voice or typing, whatever feels easier.",
  },
  {
    icon: NotebookPen,
    step: "Step 2",
    title: "We structure the evidence",
    text: "The AI organizes your narrative into six clinical domains, notes red flags, and keeps your exact words as quotes.",
  },
  {
    icon: ClipboardList,
    step: "Step 3",
    title: "Share with your doctor",
    text: "Hand your clinician a structured, actionable report — with a clear explanation behind every observation.",
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-14 sm:py-20">
      <div className="shell">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.45 }}
          className="mx-auto mb-10 max-w-2xl text-center sm:mb-12"
        >
          <p className="eyebrow eyebrow-bare justify-center">How it works</p>
          <h2 className="section-title">
            Three gentle steps from <em>worry</em> to a plan.
          </h2>
          <p className="section-lead mx-auto">
            Vaakya keeps the experience simple for you while preserving the structure clinicians need.
          </p>
        </motion.div>

        <div className="grid gap-5 md:grid-cols-3">
          {steps.map((item, index) => (
            <motion.article
              key={item.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-70px" }}
              transition={{ duration: 0.4, delay: index * 0.08 }}
              className="panel-peach relative p-7 sm:p-8"
            >
              <div className="flex items-center justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-el bg-card text-terra shadow-sm">
                  <item.icon size={22} />
                </span>
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-terra-deep/70">{item.step}</span>
              </div>
              <h3 className="mt-6 text-[1.45rem]">{item.title}</h3>
              <p className="mt-3 text-[15px] leading-7 text-taupe-dark">{item.text}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}
