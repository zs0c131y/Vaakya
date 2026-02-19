"use client"

import { motion } from "framer-motion"
import { Mic, Brain, Search, Globe, Lock, Stethoscope } from "lucide-react"

const features = [
  {
    icon: Mic,
    title: "Voice-First Interaction",
    desc: "No forms. No checkboxes. Caregivers simply describe what they observe — natural language is the interface.",
    color: "#1E3A8A",
    lightBg: "#DBEAFE",
  },
  {
    icon: Brain,
    title: "Dual Clinical Alignment",
    desc: "Simultaneously maps to DSM-5 and ISAA — the Indian Scale for Assessment of Autism — for contextually relevant evaluation.",
    color: "#7C3AED",
    lightBg: "#EDE9FE",
  },
  {
    icon: Search,
    title: "Explainable by Design",
    desc: "SHAP and LIME surface reasoning behind every prediction. Clinicians and caregivers see exactly what drove the output.",
    color: "#0F766E",
    lightBg: "#CCFBF1",
  },
  {
    icon: Globe,
    title: "Built for India",
    desc: "Designed for Indian accents, multilingual contexts, and the specific diagnostic landscape of ASD research in India.",
    color: "#16A34A",
    lightBg: "#DCFCE7",
  },
  {
    icon: Lock,
    title: "Privacy by Architecture",
    desc: "All audio is encrypted. No raw voice data is retained post-transcription. IEC-compliant governance from day one.",
    color: "#DC2626",
    lightBg: "#FEF2F2",
  },
  {
    icon: Stethoscope,
    title: "Designed for Validation",
    desc: "Built with peer review and clinical pilots in mind — not deployment at scale before evidence. Academic rigor, not startup hype.",
    color: "#F59E0B",
    lightBg: "#FFFBEB",
  },
]

export default function Differentiators() {
  return (
    <section className="py-16 px-6 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7 }}
          className="mb-10 text-center"
        >
          <span className="inline-block text-xs font-bold tracking-[0.2em] uppercase text-[#1E3A8A] bg-[#DBEAFE] px-4 py-1.5 rounded-full">
            Differentiators
          </span>
          <h2 className="mt-5 text-4xl lg:text-5xl font-bold text-[#1E293B] tracking-tight">
            What Sets{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{ backgroundImage: "linear-gradient(135deg, #1E3A8A, #0F766E)" }}
            >
              VAAKYA
            </span>{" "}
            Apart
          </h2>
          <p className="mt-4 text-[#64748B] max-w-xl mx-auto leading-relaxed">
            Every design decision serves one goal: making early ASD screening more
            accessible, more transparent, and more trustworthy.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f, i) => {
            const Icon = f.icon
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, scale: 0.96 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
                whileHover={{ y: -6, transition: { duration: 0.2 } }}
                className="group relative p-7 rounded-2xl bg-white shadow-card hover:shadow-card-hover border border-slate-100 cursor-default overflow-hidden transition-all duration-300"
              >
                {/* Hover glow */}
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"
                  style={{
                    background: `radial-gradient(ellipse at top left, ${f.lightBg}, transparent 70%)`,
                  }}
                />

                <div
                  className="relative w-12 h-12 rounded-xl flex items-center justify-center mb-5"
                  style={{ background: f.lightBg }}
                >
                  <Icon size={20} style={{ color: f.color }} />
                </div>

                <h3 className="relative text-[0.95rem] font-semibold text-[#1E293B] mb-2.5">
                  {f.title}
                </h3>
                <p className="relative text-sm text-[#64748B] leading-relaxed">{f.desc}</p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
