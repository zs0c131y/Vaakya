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
    <section
      id="partnership"
      className="py-24 sm:py-28"
      style={{ background: "color-mix(in srgb, var(--bg-canvas) 70%, var(--bg-muted) 30%)" }}
    >
      <div className="section-shell">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.45 }}
          className="mb-12"
        >
          <span className="section-kicker">Partnerships</span>
          <h2 className="section-title mt-4 max-w-2xl">
            Build responsible screening
            <span className="block text-brand"> infrastructure with us.</span>
          </h2>
          <p className="section-lead max-w-2xl">
            We are looking for institutions that want to co-design ethical, explainable, and clinically useful
            screening workflows.
          </p>
        </motion.div>

        {/* Collaboration cards */}
        <div className="grid gap-4 md:grid-cols-3">
          {collaborations.map((item, index) => {
            const Icon = item.icon
            return (
              <motion.article
                key={item.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.38, delay: index * 0.08 }}
                className="panel-soft group p-6"
              >
                <div
                  className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full text-brand transition-all group-hover:bg-brand group-hover:text-white"
                  style={{ background: "rgba(14,107,100,0.09)" }}
                >
                  <Icon size={18} />
                </div>
                <h3 className="text-xl leading-snug text-ink-strong">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-body">{item.detail}</p>
              </motion.article>
            )
          })}
        </div>

        {/* CTA panel */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.45, delay: 0.15 }}
          className="mt-6 overflow-hidden rounded-[var(--radius-xl)]"
          style={{ border: "1px solid var(--line-soft)", boxShadow: "var(--shadow-soft)" }}
        >
          {/* Top: dark gradient header */}
          <div
            className="px-7 py-8 sm:px-10 sm:py-10"
            style={{
              background: "linear-gradient(135deg, #0b1120 0%, #0e2a27 100%)",
            }}
          >
            <p
              className="text-[11px] font-semibold uppercase tracking-[0.18em]"
              style={{ color: "rgba(100,116,139,0.8)" }}
            >
              Primary contact
            </p>
            <h3
              className="mt-3 text-3xl leading-tight sm:text-4xl font-display"
              style={{ color: "#fff" }}
            >
              Start a clinical or research pilot
            </h3>
            <p
              className="mt-3 max-w-2xl text-[15px] leading-7"
              style={{ color: "rgba(148,163,184,0.9)" }}
            >
              Share your institution type, pilot context, and expected timeline. We will send a structured
              collaboration brief within 48 hours.
            </p>

            {/* Contact info */}
            <div className="mt-6 flex flex-wrap gap-3">
              <span
                className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "rgba(203,213,225,0.9)",
                }}
              >
                <Mail size={14} style={{ color: "#6ee7b7" }} />
                hello@vaakya.ai
              </span>
              <span
                className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "rgba(203,213,225,0.9)",
                }}
              >
                <PhoneCall size={14} style={{ color: "#6ee7b7" }} />
                Research desk · 48h response
              </span>
            </div>
          </div>

          {/* Bottom: light action bar */}
          <div
            className="flex flex-col gap-3 px-7 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-10"
            style={{ background: "rgba(255,255,255,0.96)", borderTop: "1px solid var(--line-soft)" }}
          >
            <p className="text-sm text-ink-body">
              We prioritize institutions with early-intervention mandates and research capacity.
            </p>
            <div className="flex shrink-0 gap-3">
              <a href="mailto:hello@vaakya.ai" className="btn-primary gap-2">
                Contact Team
                <Mail size={15} />
              </a>
              <a href="/explore" className="btn-secondary gap-2">
                Open Assistant
                <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
