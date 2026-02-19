"use client"

import { motion } from "framer-motion"
import { Mic, FileText, Network, BarChart3, Lightbulb, Compass } from "lucide-react"

const steps = [
  {
    num: "01",
    icon: Mic,
    title: "Caregiver Speaks",
    desc: "The caregiver narrates observations about the child's behavior naturally — no forms, no checklists, no jargon.",
    color: "#1E3A8A",
    lightBg: "#DBEAFE",
  },
  {
    num: "02",
    icon: FileText,
    title: "Voice to Text",
    desc: "A fine-tuned Whisper STT model transcribes the narrative, handling Indian accents and code-switching seamlessly.",
    color: "#1E3A8A",
    lightBg: "#DBEAFE",
  },
  {
    num: "03",
    icon: Network,
    title: "Criteria Mapping",
    desc: "spaCy-based NLP extracts behavioral indicators and maps them to both DSM-5 and ISAA diagnostic criteria.",
    color: "#1E3A8A",
    lightBg: "#DBEAFE",
  },
  {
    num: "04",
    icon: BarChart3,
    title: "Risk Classification",
    desc: "A transformer model predicts ASD risk likelihood and severity level (1–3) with calibrated confidence scoring.",
    color: "#0F766E",
    lightBg: "#CCFBF1",
  },
  {
    num: "05",
    icon: Lightbulb,
    title: "Explainable Output",
    desc: "SHAP and LIME surface transparent reasoning — every flagged indicator is traceable back to the original speech.",
    color: "#0F766E",
    lightBg: "#CCFBF1",
  },
  {
    num: "06",
    icon: Compass,
    title: "Clinical Guidance",
    desc: "Caregivers receive a plain-language summary and are guided toward appropriate clinical follow-up pathways.",
    color: "#0F766E",
    lightBg: "#CCFBF1",
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-16 px-6 bg-[#E0F2FE]/40">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7 }}
          className="mb-10 text-center"
        >
          <span className="inline-block text-xs font-bold tracking-[0.2em] uppercase text-[#0F766E] bg-[#CCFBF1] px-4 py-1.5 rounded-full">
            The Pipeline
          </span>
          <h2 className="mt-5 text-4xl lg:text-5xl font-bold text-[#1E293B] tracking-tight">
            A Conversational,{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{ backgroundImage: "linear-gradient(135deg, #1E3A8A, #0F766E)" }}
            >
              Explainable
            </span>{" "}
            Process
          </h2>
          <p className="mt-4 text-[#64748B] max-w-xl mx-auto leading-relaxed">
            Six carefully engineered stages that put transparency, accessibility, and
            clinical accuracy at the centre.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {steps.map((step, i) => {
            const Icon = step.icon
            return (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 36 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="group relative p-7 rounded-2xl bg-white shadow-card hover:shadow-card-hover border border-slate-100/80 transition-all duration-300 hover:-translate-y-1 overflow-hidden"
              >
                {/* Ghost step number */}
                <span
                  className="absolute top-3 right-4 text-7xl font-black select-none leading-none"
                  style={{ color: step.color, opacity: 0.04 }}
                >
                  {step.num}
                </span>

                {/* Icon */}
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center mb-5 flex-shrink-0"
                  style={{ background: step.lightBg }}
                >
                  <Icon size={19} style={{ color: step.color }} />
                </div>

                <h3 className="text-[0.95rem] font-semibold text-[#1E293B] mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-[#64748B] leading-relaxed">{step.desc}</p>

                {/* Bottom accent line */}
                <div
                  className="mt-6 h-[2px] w-full rounded-full"
                  style={{
                    background: `linear-gradient(to right, ${step.color}25, transparent)`,
                  }}
                />
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
