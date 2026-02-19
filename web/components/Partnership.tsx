"use client"

import { motion } from "framer-motion"
import { Hospital, FlaskConical, Handshake } from "lucide-react"

const partnerTypes = [
  {
    icon: Hospital,
    title: "Pediatric Clinics",
    desc: "Join our pilot validation. Help us refine screening accuracy across diverse patient populations and real clinical environments.",
    color: "#1E3A8A",
    lightBg: "#DBEAFE",
  },
  {
    icon: FlaskConical,
    title: "Research Institutions",
    desc: "Collaborate on dataset creation, model validation, bias evaluation, and peer-reviewed publication pathways.",
    color: "#0F766E",
    lightBg: "#CCFBF1",
  },
  {
    icon: Handshake,
    title: "Aligned Organisations",
    desc: "AI ethics specialists, public health institutions, child development researchers, and disability advocacy groups.",
    color: "#7C3AED",
    lightBg: "#EDE9FE",
  },
]

export default function Partnership() {
  return (
    <section id="partnership" className="py-16 px-6 bg-[#E0F2FE]/40">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7 }}
          className="mb-8 text-center"
        >
          <span className="inline-block text-xs font-bold tracking-[0.2em] uppercase text-[#0F766E] bg-[#CCFBF1] px-4 py-1.5 rounded-full">
            Partnership
          </span>
          <h2 className="mt-5 text-4xl lg:text-5xl font-bold text-[#1E293B] tracking-tight">
            Build the Future of{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{ backgroundImage: "linear-gradient(135deg, #1E3A8A, #0F766E)" }}
            >
              ASD Screening
            </span>{" "}
            With Us
          </h2>
          <p className="mt-4 text-[#64748B] max-w-xl mx-auto text-base leading-relaxed">
            We&apos;re seeking clinical, academic, and institutional partners to validate
            VAAKYA and bring it to the families who need it most.
          </p>
        </motion.div>

        {/* Partner types */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-12">
          {partnerTypes.map((type, i) => {
            const Icon = type.icon
            return (
              <motion.div
                key={type.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-6 rounded-xl bg-white shadow-card border border-slate-100 text-left hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300"
              >
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center mb-4"
                  style={{ background: type.lightBg }}
                >
                  <Icon size={18} style={{ color: type.color }} />
                </div>
                <h3 className="text-sm font-semibold text-[#1E293B] mb-2">{type.title}</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">{type.desc}</p>
              </motion.div>
            )
          })}
        </div>

        {/* CTA card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="p-8 sm:p-10 rounded-2xl text-center bg-white border border-slate-200 shadow-lg overflow-hidden relative"
        >
          {/* Background decorative gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#DBEAFE]/40 via-transparent to-[#CCFBF1]/30 pointer-events-none" />

          <h3 className="relative text-2xl font-bold text-[#1E293B] mb-2.5">
            Interested in Collaboration?
          </h3>
          <p className="relative text-[#64748B] mb-7 text-sm max-w-md mx-auto leading-relaxed">
            We are in active research phase and welcome clinical partnerships,
            institutional collaborations, and academic engagement.
          </p>
          <div className="relative flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="mailto:hello@vaakya.ai"
              className="px-8 py-3.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:shadow-lg hover:shadow-blue-900/15 hover:scale-[1.02] active:scale-[0.98]"
              style={{
                background: "linear-gradient(135deg, #1E3A8A, #0F766E)",
              }}
            >
              Get In Touch
            </a>
            <a
              href="#"
              className="px-8 py-3.5 rounded-xl text-sm font-medium text-[#1E3A8A] border border-[#DBEAFE] hover:bg-[#DBEAFE]/40 hover:border-[#93C5FD] transition-all duration-200"
            >
              Stay Updated
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
