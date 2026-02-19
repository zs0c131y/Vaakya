"use client"

import { motion } from "framer-motion"
import { Clock, MapPin, Languages, Eye } from "lucide-react"

const problems = [
  {
    icon: Clock,
    stat: "2–3 hrs",
    label: "Standard Screening Time",
    desc: "Traditional ASD assessments are exhaustive and resource-intensive, creating long waiting times.",
    accent: "#DC2626",
    lightBg: "#FEF2F2",
    border: "#FECACA",
  },
  {
    icon: MapPin,
    stat: "Scarce",
    label: "Specialist Availability",
    desc: "Pediatric neurologists and clinical psychologists are rarely accessible in tier-2 and tier-3 cities.",
    accent: "#DC2626",
    lightBg: "#FEF2F2",
    border: "#FECACA",
  },
  {
    icon: Languages,
    stat: "22+",
    label: "Indian Languages",
    desc: "Linguistic and cultural barriers prevent standardised screening from reaching millions of families.",
    accent: "#F59E0B",
    lightBg: "#FFFBEB",
    border: "#FDE68A",
  },
  {
    icon: Eye,
    stat: "Opaque",
    label: "Existing AI Tools",
    desc: "Most AI screening solutions offer no explanations — caregivers are left with a verdict, not understanding.",
    accent: "#F59E0B",
    lightBg: "#FFFBEB",
    border: "#FDE68A",
  },
]

export default function Problem() {
  return (
    <section id="problem" className="py-16 px-6 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7 }}
          className="mb-8 text-center"
        >
          <span className="inline-block text-xs font-bold tracking-[0.2em] uppercase text-[#1E3A8A] bg-[#DBEAFE] px-4 py-1.5 rounded-full">
            The Challenge
          </span>
          <h2 className="mt-5 text-4xl lg:text-5xl font-bold text-[#1E293B] tracking-tight">
            Early Screening Shouldn&apos;t Require{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: "linear-gradient(135deg, #1E3A8A, #0F766E)",
              }}
            >
              Specialist Access
            </span>
          </h2>
          <p className="mt-4 text-[#64748B] max-w-xl mx-auto text-base lg:text-lg leading-relaxed">
            Parents often notice concerns early — but structured screening and expert
            validation remain consistently out of reach.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {problems.map((p, i) => {
            const Icon = p.icon
            return (
              <motion.div
                key={p.stat}
                initial={{ opacity: 0, y: 36 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="group relative p-7 rounded-2xl bg-white shadow-card hover:shadow-card-hover transition-all duration-300 hover:-translate-y-1 cursor-default border border-slate-100"
              >
                {/* Decorative corner accent */}
                <div
                  className="absolute top-0 right-0 w-20 h-20 rounded-bl-[100%] opacity-40 transition-opacity group-hover:opacity-70"
                  style={{ background: p.lightBg }}
                />

                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mb-5"
                  style={{ background: p.lightBg }}
                >
                  <Icon size={18} style={{ color: p.accent }} />
                </div>
                <div
                  className="text-3xl font-black mb-1 tracking-tight"
                  style={{ color: p.accent }}
                >
                  {p.stat}
                </div>
                <div className="text-sm font-semibold text-[#1E293B] mb-2.5">{p.label}</div>
                <p className="text-xs text-[#64748B] leading-relaxed">{p.desc}</p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
