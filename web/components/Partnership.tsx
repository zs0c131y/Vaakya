"use client"

import { motion } from "framer-motion"
import { Building2, GraduationCap, Mail, ShieldCheck, Stethoscope } from "lucide-react"
import ScreeningMenu from "@/components/ScreeningMenu"

const partners = [
  { icon: Stethoscope, title: "Developmental clinics", text: "Tell us if the summaries actually help at intake." },
  { icon: GraduationCap, title: "Research labs", text: "Help us check the labelling, test the results and look for bias." },
  { icon: Building2, title: "Public health teams", text: "Try early screening across a wider community." },
]

export default function Partnership() {
  return (
    <section id="partnership" className="section-pad">
      <div className="shell">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.45 }}
          className="mx-auto mb-10 max-w-2xl text-center"
        >
          <p className="eyebrow eyebrow-bare justify-center">Pilot partners</p>
          <h2 className="section-title">
            Help us build this <em>on solid evidence.</em>
          </h2>
          <p className="section-lead mx-auto">
            We&apos;re working with clinicians and researchers to test how Vaakya performs, and to make sure
            families&apos; information is handled properly.
          </p>
        </motion.div>

        <div className="grid gap-4 md:grid-cols-3">
          {partners.map((partner, index) => (
            <motion.article
              key={partner.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.35, delay: index * 0.06 }}
              className="panel p-6 text-center sm:p-8"
            >
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-el bg-peach-light text-terra">
                <partner.icon size={21} />
              </span>
              <h3 className="mt-5 text-[1.3rem]">{partner.title}</h3>
              <p className="mt-2.5 text-sm leading-6 text-taupe-dark">{partner.text}</p>
            </motion.article>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="panel-peach mt-8 flex flex-col gap-6 p-7 sm:p-8 lg:flex-row lg:items-center lg:justify-between"
        >
          <div className="flex items-start gap-3">
            <ShieldCheck size={19} className="mt-1 shrink-0 text-terra" />
            <p className="max-w-xl text-[15px] leading-7 text-ink-body">
              Every partnership starts by agreeing on consent, privacy, how long data is kept, who can see it,
              and who reviews it.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center">
            <a href="mailto:hello@vaakya.ai" className="btn-primary">
              Get in touch
              <Mail size={15} />
            </a>
            <ScreeningMenu className="btn-secondary" align="right" />
          </div>
        </motion.div>
      </div>
    </section>
  )
}
