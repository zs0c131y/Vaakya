"use client"

import { motion } from "framer-motion"
import { ArrowRight, Building2, GraduationCap, Handshake, Mail, PhoneCall } from "lucide-react"

const collaborations = [
  {
    icon: Building2,
    title: "Clinical pilot partners",
    detail: "Pediatric and developmental care centers that can co-evaluate utility in real care workflows.",
  },
  {
    icon: GraduationCap,
    title: "Academic validation teams",
    detail: "Universities and research labs interested in evidence generation, bias analysis, and publication.",
  },
  {
    icon: Handshake,
    title: "Public health collaborators",
    detail: "Organizations focused on inclusive early-screening pathways and implementation at scale.",
  },
]

export default function Partnership() {
  return (
    <section id="partnership" className="pb-20 pt-16 sm:pb-24 sm:pt-20">
      <div className="section-shell">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-120px" }}
          transition={{ duration: 0.45 }}
          className="mb-8"
        >
          <span className="section-kicker">Partnerships</span>
          <h2 className="mt-4 text-3xl leading-[1.08] text-ink-strong sm:text-4xl lg:text-[2.8rem]">
            Build Responsible Screening
            <span className="block text-brand">Infrastructure With Us</span>
          </h2>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-ink-body sm:text-base">
            We are looking for institutions that want to co-design ethical, explainable, and clinically useful screening workflows.
          </p>
        </motion.div>

        <div className="grid gap-4 md:grid-cols-3">
          {collaborations.map((item, index) => {
            const Icon = item.icon
            return (
              <motion.article
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-70px" }}
                transition={{ duration: 0.34, delay: index * 0.07 }}
                className="panel-soft p-5 sm:p-5"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand shadow-soft">
                  <Icon size={17} />
                </span>
                <h3 className="mt-4 text-[1.5rem] leading-tight text-ink-strong">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-body">{item.detail}</p>
              </motion.article>
            )
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-70px" }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="panel mt-5 grid gap-6 p-6 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-center"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.13em] text-ink-muted">Primary contact</p>
            <h3 className="mt-2 text-3xl leading-tight text-ink-strong sm:text-4xl">Start a clinical or research pilot</h3>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-body sm:text-base">
              Share your institution type, pilot context, and expected timeline. We will send a structured collaboration brief.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-sm text-ink-body">
              <span className="inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1.5" style={{ borderColor: "var(--line-soft)" }}>
                <Mail size={14} className="text-brand" />
                hello@vaakya.ai
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1.5" style={{ borderColor: "var(--line-soft)" }}>
                <PhoneCall size={14} className="text-brand" />
                Research desk response within 48h
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
            <a href="mailto:hello@vaakya.ai" className="btn-primary gap-2">
              Contact Team
              <Mail size={15} />
            </a>
            <a href="/explore" className="btn-secondary gap-2">
              Open Assistant
              <ArrowRight size={15} />
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
