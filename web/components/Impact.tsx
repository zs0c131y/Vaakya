"use client"

import { motion } from "framer-motion"
import { TrendingUp, Users, Globe2, BookOpen } from "lucide-react"

const impacts = [
  {
    icon: TrendingUp,
    headline: "Faster Triage",
    desc: "Reduce initial screening time from hours to minutes — enabling clinics to meaningfully expand their reach.",
    color: "#1E3A8A",
    lightBg: "#DBEAFE",
  },
  {
    icon: Users,
    headline: "Broader Access",
    desc: "Reach caregivers in regions where specialist access is limited, bringing structured assessment closer to families who need it.",
    color: "#0F766E",
    lightBg: "#CCFBF1",
  },
  {
    icon: Globe2,
    headline: "India-Scale Research",
    desc: "Building the first structured speech dataset of Indian caregivers aligned with ISAA criteria — a contribution to the field, not just a product.",
    color: "#1E3A8A",
    lightBg: "#DBEAFE",
  },
  {
    icon: BookOpen,
    headline: "Research Contribution",
    desc: "Open pathways for peer-reviewed publication, evidence-based policy, and improved outcomes in Indian ASD care.",
    color: "#0F766E",
    lightBg: "#CCFBF1",
  },
]

export default function Impact() {
  return (
    <section id="impact" className="py-16 px-6 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7 }}
          className="mb-10 text-center"
        >
          <span className="inline-block text-xs font-bold tracking-[0.2em] uppercase text-[#1E3A8A] bg-[#DBEAFE] px-4 py-1.5 rounded-full">
            Impact Vision
          </span>
          <h2 className="mt-5 text-4xl lg:text-5xl font-bold text-[#1E293B] tracking-tight">
            Enabling Earlier Intervention,{" "}
            <br className="hidden sm:block" />
            <span
              className="bg-clip-text text-transparent"
              style={{ backgroundImage: "linear-gradient(135deg, #1E3A8A, #0F766E)" }}
            >
              Improving Outcomes
            </span>
          </h2>
          <p className="mt-4 text-[#64748B] max-w-xl mx-auto leading-relaxed">
            The earlier a child is identified, the more effective the intervention.
            VAAKYA exists to reduce that critical delay — systematically, and at scale.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {impacts.map((item, i) => {
            const Icon = item.icon
            return (
              <motion.div
                key={item.headline}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="group relative p-8 rounded-2xl bg-white shadow-card border border-slate-100 hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300 overflow-hidden"
              >
                {/* Decorative gradient blob */}
                <div
                  className="absolute -top-12 -right-12 w-40 h-40 rounded-full blur-3xl opacity-0 group-hover:opacity-60 transition-opacity duration-500"
                  style={{ background: item.lightBg }}
                />

                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-5 relative"
                  style={{ background: item.lightBg }}
                >
                  <Icon size={22} style={{ color: item.color }} />
                </div>
                <h3 className="relative text-xl font-bold text-[#1E293B] mb-3">{item.headline}</h3>
                <p className="relative text-[#64748B] leading-relaxed text-sm">{item.desc}</p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
