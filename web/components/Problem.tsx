"use client"

import { motion } from "framer-motion"
import { Clock3, FileQuestion, Languages, Route, ShieldCheck } from "lucide-react"

const realities = [
  {
    icon: FileQuestion,
    title: "Concerns arrive as a story",
    text: "Speech, routines, sleep, play, school, and sensory responses rarely fit neatly into a single form.",
  },
  {
    icon: Clock3,
    title: "Useful detail fades with time",
    text: "When access to specialist care is delayed, early observations can remain scattered or undocumented.",
  },
  {
    icon: Languages,
    title: "Context is multilingual",
    text: "Caregivers naturally move between languages and familiar expressions that standard questionnaires may not capture.",
  },
  {
    icon: Route,
    title: "Families need a responsible next step",
    text: "Guidance should help people prepare for care without creating alarm, certainty, or false reassurance.",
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
              Important context is often lost <em>before</em> the appointment.
            </h2>
            <p className="section-lead">
              Vaakya improves the quality of the first handoff: fewer rigid forms, more careful listening, and a
              clear boundary between screening support and diagnosis.
            </p>

            <div className="mt-8 flex max-w-lg items-start gap-3 rounded-[18px] border border-sage/15 bg-sage-wash px-4 py-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-sage shadow-sm">
                <ShieldCheck size={16} />
              </span>
              <div>
                <p className="text-xs font-extrabold text-espresso">A deliberate clinical boundary</p>
                <p className="mt-1 text-xs leading-5 text-taupe-dark">
                  The service organizes observations and supports preparation. Qualified professionals remain responsible for evaluation.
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
