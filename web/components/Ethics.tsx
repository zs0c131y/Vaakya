"use client"

import { motion } from "framer-motion"
import { Shield, Lock, Activity, Scale, CheckCircle2 } from "lucide-react"

const points = [
  {
    icon: Shield,
    title: "Screening Aid, Not Diagnosis",
    desc: "VAAKYA does not replace professional clinical assessment. Every output is framed as preliminary and indicative only.",
  },
  {
    icon: Lock,
    title: "Encrypted & Anonymised",
    desc: "Caregiver data is encrypted at rest and in transit. Transcripts are anonymised. Raw audio is not retained after processing.",
  },
  {
    icon: Activity,
    title: "Clinical Validation First",
    desc: "No broad deployment before prospective clinical validation and peer-reviewed evidence. Research rigour, not deployment speed.",
  },
  {
    icon: Scale,
    title: "Bias & Fairness Evaluation",
    desc: "Model performance is continuously audited across linguistic, demographic, and socioeconomic subgroups.",
  },
  {
    icon: CheckCircle2,
    title: "IEC & Consent Compliance",
    desc: "Research follows Institutional Ethics Committee guidelines. Informed caregiver consent is required before any data collection.",
  },
]

export default function Ethics() {
  return (
    <section id="ethics" className="py-16 px-6 bg-[#E0F2FE]/40">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-16 items-start">
          {/* Left sticky header */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7 }}
            className="lg:sticky lg:top-28"
          >
            <span className="inline-block text-xs font-bold tracking-[0.2em] uppercase text-[#0F766E] bg-[#CCFBF1] px-4 py-1.5 rounded-full">
              Ethics &amp; Safety
            </span>
            <h2 className="mt-5 text-4xl lg:text-5xl font-bold text-[#1E293B] tracking-tight leading-tight">
              Responsible AI{" "}
              <br className="hidden sm:block" />
              <span
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: "linear-gradient(135deg, #1E3A8A, #0F766E)" }}
              >
                in Healthcare
              </span>
            </h2>
            <p className="mt-5 text-[#64748B] text-base leading-relaxed max-w-sm">
              In healthcare AI, trust is not a feature — it is the baseline requirement.
              Every decision in VAAKYA is made with clinical responsibility and
              caregiver safety as the primary constraint.
            </p>

            {/* Disclaimer box */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.35 }}
              className="mt-8 p-5 rounded-xl bg-[#F0FDFA] border border-[#99F6E4]"
            >
              <p className="text-sm text-[#64748B] leading-relaxed">
                <span className="text-[#0F766E] font-semibold">Disclaimer: </span>
                This system is designed as a preliminary screening aid and does not
                provide medical diagnosis. Clinical consultation is recommended for
                formal evaluation of Autism Spectrum Disorder.
              </p>
            </motion.div>
          </motion.div>

          {/* Right: trust points */}
          <div className="flex flex-col gap-4">
            {points.map((p, i) => {
              const Icon = p.icon
              return (
                <motion.div
                  key={p.title}
                  initial={{ opacity: 0, x: 24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.5, delay: i * 0.09 }}
                  className="flex gap-4 p-5 rounded-xl bg-white shadow-card border border-slate-100 hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200"
                >
                  <div
                    className="mt-0.5 w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-[#CCFBF1]"
                  >
                    <Icon size={15} className="text-[#0F766E]" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#1E293B] mb-1">{p.title}</h3>
                    <p className="text-sm text-[#64748B] leading-relaxed">{p.desc}</p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
