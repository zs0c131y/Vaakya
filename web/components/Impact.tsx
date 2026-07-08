"use client"

import { motion } from "framer-motion"
import { BarChart3, BookOpenText, CheckCircle2, FlaskConical, UsersRound } from "lucide-react"

const milestones = [
  "Consent-based screening sessions",
  "Clinician-labeled records",
  "Model improvement and calibration",
  "Bias, safety, and usability validation",
]

const audiences = [
  { icon: UsersRound, value: "Caregivers", label: "Lower-friction narrative capture" },
  { icon: BookOpenText, value: "Clinicians", label: "Reviewable behavior summaries" },
  { icon: FlaskConical, value: "Researchers", label: "Structured validation workflow" },
  { icon: BarChart3, value: "Screening model", label: "Improved through reviewed evidence" },
]

export default function Impact() {
  return (
    <section id="impact" className="py-14 sm:py-20">
      <div className="shell">
        <div className="grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:gap-14">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.45 }}
            className="panel p-8 sm:p-10"
          >
            <p className="eyebrow">Research path</p>
            <h2 className="section-title">
              From useful intake tool to <em>validated</em> screening model.
            </h2>
            <p className="section-lead">
              Vaakya turns caregiver observations into reviewable screening evidence, while consented records
              support validation, calibration, and responsible model improvement.
            </p>

            <ul className="mt-8 space-y-3">
              {milestones.map((item, index) => (
                <motion.li
                  key={item}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.06 }}
                  className="flex items-center gap-3 rounded-el bg-oat px-4 py-3.5"
                >
                  <CheckCircle2 size={17} className="shrink-0 text-terra" />
                  <span className="text-[15px] font-bold text-espresso">{item}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="grid gap-4 sm:grid-cols-2 lg:self-start"
          >
            {audiences.map((item) => (
              <div key={item.value} className="panel-peach p-6 sm:p-7">
                <span className="grid h-11 w-11 place-items-center rounded-el bg-card text-terra shadow-sm">
                  <item.icon size={19} />
                </span>
                <h3 className="mt-5 text-[1.3rem]">{item.value}</h3>
                <p className="mt-2 text-sm leading-6 text-taupe-dark">{item.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  )
}
