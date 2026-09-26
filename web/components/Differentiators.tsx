"use client"

import { motion } from "framer-motion"
import { ClipboardCheck, LockKeyhole, MessageSquareText, Radar, ShieldAlert, Workflow } from "lucide-react"
import ScreeningMenu from "@/components/ScreeningMenu"

const principles = [
  {
    icon: MessageSquareText,
    title: "Talk normally",
    copy: "You don't need to know any clinical terms to begin.",
  },
  {
    icon: Workflow,
    title: "Gentle questions",
    copy: "Vaakya asks about what daily life looks like, so the picture is clearer.",
  },
  {
    icon: ShieldAlert,
    title: "Straight answers",
    copy: "It tells you what the patterns point to, and what to watch for and ask about.",
  },
  {
    icon: Radar,
    title: "Serious signs get flagged",
    copy: "Loss of skills, safety worries or major difficulties are pointed out so you can seek help sooner.",
  },
  {
    icon: ClipboardCheck,
    title: "Gets better over time",
    copy: "If you agree, what you share can be reviewed to make Vaakya more useful for other families.",
  },
  {
    icon: LockKeyhole,
    title: "Your privacy",
    copy: "You can see who has access to your information and why.",
  },
]

export default function Differentiators() {
  return (
    <section id="differentiators" className="section-pad pt-4 sm:pt-8">
      <div className="shell">
        <div className="panel-night overflow-hidden">
          <div className="grid gap-0 lg:grid-cols-[0.9fr_1.1fr]">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.45 }}
              className="p-8 text-peach-light sm:p-10 lg:p-12"
            >
              <p className="eyebrow text-peach">What we believe</p>
              <h2 className="mt-5 max-w-xl text-[2rem] leading-[1.12] text-[#F8FAFB] sm:text-[2.65rem]">
                We&apos;d rather <em className="text-peach">be clear about our limits</em> than overpromise.
              </h2>
              <p className="mt-5 max-w-lg text-[15px] leading-7 text-[#C7D0D7]">
                Vaakya helps you see what you&apos;ve shared, what is still unclear, and when it&apos;s time to
                talk to a clinician.
              </p>
              <div className="mt-8">
                <ScreeningMenu className="inline-flex h-12 items-center gap-2 rounded-el bg-peach px-6 text-sm font-bold text-espresso transition hover:bg-peach-light" />
              </div>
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
                  <h3 className="mt-4 font-sans text-lg font-extrabold text-[#F8FAFB]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#A9B5BE]">{item.copy}</p>
                </motion.article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
