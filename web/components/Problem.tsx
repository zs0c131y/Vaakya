"use client"

import { motion } from "framer-motion"
import { Clock3, FileQuestion, Languages, Route, ShieldCheck } from "lucide-react"

const realities = [
  {
    icon: FileQuestion,
    title: "It rarely fits in a form",
    text: "Speech, sleep, play, school, how they react to noise or change. It all gets mixed together when you try to explain it.",
  },
  {
    icon: Clock3,
    title: "Details slip away",
    text: "Appointments can be weeks or months off, and by then it is hard to remember what you saw and when.",
  },
  {
    icon: Languages,
    title: "You may not think in one language",
    text: "Most of us switch between languages at home. Questionnaires usually don't.",
  },
  {
    icon: Route,
    title: "You need to know what to do next",
    text: "Something calm and honest, that neither scares you nor tells you everything is fine.",
  },
]

export default function Problem() {
  return (
    <section id="problem" className="section-pad border-y border-line-faint bg-white/55">
      <div className="shell">
        <div className="grid gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16 xl:gap-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.45 }}
            className="lg:sticky lg:top-28 lg:self-start"
          >
            <p className="eyebrow">Why Vaakya exists</p>
            <h2 className="section-title max-w-xl">
              A lot gets forgotten <em>before</em> the appointment.
            </h2>
            <p className="section-lead">
              Vaakya lets you talk it through instead of ticking boxes, so the clinician hears the full picture
              from the first visit.
            </p>

            <div className="mt-8 flex max-w-lg items-start gap-3 rounded-[18px] border border-sage/15 bg-sage-wash px-4 py-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-sage shadow-sm">
                <ShieldCheck size={16} />
              </span>
              <div>
                <p className="text-xs font-extrabold text-espresso">What happens next</p>
                <p className="mt-1 text-xs leading-5 text-taupe-dark">
                  Vaakya tells you what it sees in what you shared. A clinician then confirms it and plans next steps.
                </p>
              </div>
            </div>
          </motion.div>

          <div className="overflow-hidden rounded-[22px] border border-line-faint bg-white shadow-card">
            {realities.map((item, index) => (
              <motion.article
                key={item.title}
                initial={{ opacity: 0, x: 14 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-70px" }}
                transition={{ duration: 0.34, delay: index * 0.055 }}
                className={`group grid gap-4 p-5 transition hover:bg-oat/70 sm:grid-cols-[44px_minmax(0,1fr)_32px] sm:items-start sm:p-6 ${
                  index > 0 ? "border-t border-line-faint" : ""
                }`}
              >
                <span className="icon-tile"><item.icon size={18} /></span>
                <div>
                  <h3 className="font-sans text-base font-extrabold text-espresso">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-taupe-dark">{item.text}</p>
                </div>
                <span className="hidden pt-1 text-right font-mono text-[10px] font-semibold text-taupe-light sm:block">
                  0{index + 1}
                </span>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
