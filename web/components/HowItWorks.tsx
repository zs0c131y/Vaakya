"use client"

import { motion } from "framer-motion"
import { ClipboardList, Mic, NotebookPen } from "lucide-react"

const steps = [
  {
    icon: Mic,
    step: "01",
    title: "Tell us what you've noticed",
    text: "Speak or type, in whatever words come to you. No medical terms, no timeline, no forms.",
  },
  {
    icon: NotebookPen,
    step: "02",
    title: "Answer a few questions",
    text: "Vaakya sorts what you've said and asks about anything that's unclear, one question at a time.",
  },
  {
    icon: ClipboardList,
    step: "03",
    title: "Take it to the appointment",
    text: "You get a clear result and a short summary that shows where each point came from, ready to share with a clinician.",
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="section-pad">
      <div className="shell">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.45 }}
          className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr] lg:items-end"
        >
          <div>
            <p className="eyebrow">How it works</p>
            <h2 className="section-title max-w-2xl">
              From a worry to <em>something you can share.</em>
            </h2>
          </div>
          <p className="max-w-2xl text-[15px] leading-7 text-taupe-dark lg:justify-self-end lg:pb-1">
            It stays simple for you, and gives the clinician more to work with.
          </p>
        </motion.div>

        <div className="relative mt-12 grid gap-5 md:grid-cols-3 lg:mt-16 lg:gap-8">
          <div aria-hidden className="absolute left-[16.6%] right-[16.6%] top-7 hidden border-t border-dashed border-terra/30 md:block" />
          {steps.map((item, index) => (
            <motion.article
              key={item.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-70px" }}
              transition={{ duration: 0.38, delay: index * 0.08 }}
              className="relative rounded-[22px] border border-line-faint bg-white p-6 shadow-card sm:p-7"
            >
              <div className="flex items-center justify-between">
                <span className="relative z-10 grid h-14 w-14 place-items-center rounded-[18px] bg-espresso text-white shadow-[0_14px_28px_-18px_rgba(23,33,43,.75)]">
                  <item.icon size={21} />
                </span>
                <span className="font-mono text-xs font-semibold text-terra-deep">{item.step}</span>
              </div>
              <h3 className="mt-7 font-sans text-lg font-extrabold text-espresso">{item.title}</h3>
              <p className="mt-3 text-sm leading-6 text-taupe-dark">{item.text}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}
