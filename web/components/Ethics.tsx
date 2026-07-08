"use client"

import { motion } from "framer-motion"
import { Database, Eye, HeartHandshake, KeyRound, Lock, Scale, UserCheck } from "lucide-react"

const safeguards = [
  {
    icon: UserCheck,
    title: "Consent before capture",
    text: "The chat page requires consent before screening records are used to improve Vaakya.",
  },
  {
    icon: Database,
    title: "Training-data clarity",
    text: "Users are told that structured records may support screening-model improvement and validation.",
  },
  {
    icon: Lock,
    title: "Protected records",
    text: "Screening records are handled with privacy, retention, and secure-storage responsibilities.",
  },
  {
    icon: KeyRound,
    title: "Role-based access",
    text: "Clinical, research, administrative, and audit responsibilities are separated by access role.",
  },
  {
    icon: Eye,
    title: "Auditability",
    text: "Every extraction should remain traceable to source statements and reviewable by humans.",
  },
  {
    icon: Scale,
    title: "Bias review",
    text: "Validation must compare performance across language, region, age, and demographic slices.",
  },
]

export default function Ethics() {
  return (
    <section id="ethics" className="py-14 sm:py-20">
      {/* Full-width trust banner */}
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5 }}
        className="bg-oat-deep py-10 sm:py-12"
      >
        <div className="shell flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-el bg-card text-terra shadow-sm">
              <HeartHandshake size={22} />
            </span>
            <div>
              <p className="font-display text-xl font-semibold text-espresso sm:text-2xl">
                Vaakya is a screening assistant, not a diagnostic tool.
              </p>
              <p className="mt-1.5 max-w-2xl text-[15px] leading-7 text-taupe-dark">
                We protect your data and help you prepare for a medical professional. Formal evaluation always
                belongs to qualified clinicians.
              </p>
            </div>
          </div>
          <a href="/explore" className="btn-secondary shrink-0 bg-card">
            Read the consent notice
          </a>
        </div>
      </motion.div>

      <div className="shell mt-10 sm:mt-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.45 }}
          className="mb-10 max-w-2xl"
        >
          <p className="eyebrow">Consent & governance</p>
          <h2 className="section-title">
            Privacy needs to be <em>visible</em> before the first message.
          </h2>
          <p className="section-lead">
            The experience states what is collected, why it is collected, and how consent, retention, secure
            access, and human review shape responsible use.
          </p>
        </motion.div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {safeguards.map((item, index) => (
            <motion.article
              key={item.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.32, delay: index * 0.04 }}
              className="panel p-6 sm:p-7"
            >
              <span className="grid h-11 w-11 place-items-center rounded-el bg-peach-light text-terra">
                <item.icon size={19} />
              </span>
              <h3 className="mt-5 text-[1.25rem]">{item.title}</h3>
              <p className="mt-2.5 text-sm leading-6 text-taupe-dark">{item.text}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}
