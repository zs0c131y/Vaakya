"use client"

import { motion } from "framer-motion"
import { Eye, HeartHandshake, KeyRound, Lock, Scale, UserCheck } from "lucide-react"

const safeguards = [
  {
    icon: UserCheck,
    title: "You decide",
    text: "Whether we can keep your conversation to improve Vaakya is up to you.",
  },
  {
    icon: Eye,
    title: "No surprises",
    text: "If you agree, we tell you how your information may be used.",
  },
  {
    icon: Lock,
    title: "Kept private",
    text: "We limit who can see what you share.",
  },
  {
    icon: KeyRound,
    title: "Only the people who need it",
    text: "Access depends on someone's role in your care.",
  },
  {
    icon: Eye,
    title: "Nothing hidden",
    text: "A clinician can see exactly what you said that led to each point in the summary.",
  },
  {
    icon: Scale,
    title: "Works for everyone",
    text: "We check how well Vaakya works for families of different languages, ages and backgrounds.",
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
                Vaakya gives you an answer. A clinician confirms it.
              </p>
              <p className="mt-1.5 max-w-2xl text-[15px] leading-7 text-taupe-dark">
                Take the result to a qualified clinician for a full assessment. What you share stays private.
              </p>
            </div>
          </div>
          <a href="/explore" className="btn-secondary shrink-0 bg-card">
            How we use your information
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
          <p className="eyebrow">Your privacy</p>
          <h2 className="section-title">
            You should know what happens to your words <em>before you say them.</em>
          </h2>
          <p className="section-lead">
            Before you start, we explain what we collect, why, how long we keep it, and who can see it.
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
