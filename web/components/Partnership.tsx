"use client"

import { motion } from "framer-motion"
import { ArrowRight, Building2, GraduationCap, Mail, ShieldCheck, Stethoscope } from "lucide-react"

const partners = [
  { icon: Stethoscope, title: "Developmental clinics", text: "Evaluate intake quality and handoff usefulness." },
  { icon: GraduationCap, title: "Research labs", text: "Design labeling protocols, validation sets, and bias tests." },
  { icon: Building2, title: "Public health teams", text: "Explore scalable early-screening workflows." },
]

export default function Partnership() {
  return (
    <section id="partnership" className="py-20 sm:py-24">
      <div className="section-shell">
        <div className="surface overflow-hidden">
          <div className="grid lg:grid-cols-[0.85fr_1.15fr]">
            <motion.div
              initial={{ opacity: 0, x: -18 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.45 }}
              className="bg-[#101828] p-6 text-white sm:p-8 lg:p-10"
            >
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-emerald-200">
                Pilot partners
              </span>
              <h2 className="mt-5 text-4xl leading-tight text-white sm:text-5xl">
                Help validate the tool before it becomes a model.
              </h2>
              <p className="mt-5 text-[15px] leading-7 text-slate-300">
                We work with clinical and research partners to review screening workflows, strengthen evidence
                quality, and keep caregiver data governed responsibly.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
                <a href="mailto:hello@vaakya.ai" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-black text-slate-950">
                  Contact team
                  <Mail size={15} />
                </a>
                <a href="/explore" className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/15 px-5 text-sm font-black text-white">
                  Open assistant
                  <ArrowRight size={15} />
                </a>
              </div>
            </motion.div>

            <div className="grid gap-0 md:grid-cols-3">
              {partners.map((partner, index) => {
                const Icon = partner.icon
                return (
                  <motion.article
                    key={partner.title}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{ duration: 0.35, delay: index * 0.06 }}
                    className="border-b border-black/10 p-6 md:border-r md:p-7"
                  >
                    <Icon size={20} className="text-brand" />
                    <h3 className="mt-7 text-2xl text-ink-strong">{partner.title}</h3>
                    <p className="mt-3 text-sm leading-6 text-ink-body">{partner.text}</p>
                  </motion.article>
                )
              })}
              <div className="p-6 md:col-span-3 md:p-7">
                <div className="flex flex-col gap-3 rounded-2xl bg-brand/8 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <ShieldCheck size={18} className="mt-0.5 text-brand" />
                    <p className="text-sm leading-6 text-ink-body">
                      Every partnership begins with clear consent, privacy, retention, secure access, and
                      clinician review responsibilities.
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-black text-brand">hello@vaakya.ai</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
