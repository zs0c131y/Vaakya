"use client"

import { motion } from "framer-motion"
import { Shield, ChevronDown } from "lucide-react"

// Pre-computed bars — deterministic to avoid SSR/hydration mismatch
const WAVE_BARS = Array.from({ length: 56 }, (_, i) => {
  const pos = i / 55
  const envelope = Math.pow(Math.cos((pos - 0.5) * Math.PI), 2)
  const h =
    envelope *
    (52 +
      Math.sin(i * 0.38) * 22 +
      Math.sin(i * 0.91 + 1.3) * 14 +
      Math.sin(i * 1.73 + 2.7) * 8)
  return {
    id: i,
    height: Math.max(5, Math.min(94, Math.round(h))),
    delay: parseFloat(((i * 0.065) % 1.15).toFixed(3)),
    duration: parseFloat((0.72 + ((i * 11) % 8) * 0.115).toFixed(3)),
  }
})

export default function Hero() {
  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#1E3A8A] via-[#163170] to-[#0F766E]" />

      {/* Ambient decorative layers */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Soft radial glows */}
        <div className="absolute top-[10%] -left-32 w-[500px] h-[500px] bg-white/[0.04] rounded-full blur-[100px]" />
        <div className="absolute bottom-[10%] right-[5%] w-[450px] h-[450px] bg-teal-400/[0.06] rounded-full blur-[100px]" />
        <div className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-blue-300/[0.04] rounded-full blur-[80px]" />

        {/* Dot grid overlay */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.2) 1px, transparent 1px)`,
            backgroundSize: "40px 40px",
            maskImage:
              "radial-gradient(ellipse 70% 70% at 50% 40%, black 30%, transparent 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 70% 70% at 50% 40%, black 30%, transparent 100%)",
          }}
        />

      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 w-full max-w-5xl mx-auto pt-28 pb-20">
        {/* Status pill */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.15 }}
          className="mb-10 inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-white/[0.1] backdrop-blur-md border border-white/[0.15] text-xs text-white/80"
        >
          <span className="relative flex h-1.5 w-1.5 flex-shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
          </span>
          Research &amp; Development Phase
          <span className="h-3.5 w-px bg-white/20" />
          <Shield size={11} className="text-white/70" />
          IEC Approved
        </motion.div>

        {/* Main title */}
        <motion.h1
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="text-[clamp(4.5rem,14vw,11rem)] font-black tracking-tighter leading-none select-none text-white"
          style={{
            textShadow: "0 4px 40px rgba(0,0,0,0.15)",
          }}
        >
          VAAKYA
        </motion.h1>

        {/* Tagline */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.48 }}
          className="mt-5 text-lg sm:text-xl lg:text-[1.35rem] font-light text-white/70 max-w-2xl leading-relaxed"
        >
          Explainable Voice AI for Early{" "}
          <span className="font-semibold text-white">Autism Screening</span> in India
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.65 }}
          className="mt-2.5 text-sm text-white/35 italic tracking-wide"
        >
          &ldquo;Helping caregivers speak. Helping children be heard.&rdquo;
        </motion.p>

        {/* Waveform */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0.35 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 1.1, delay: 0.72, ease: [0.22, 1, 0.36, 1] }}
          className="my-14 w-full max-w-[580px] mx-auto"
        >
          <div className="flex items-end justify-center gap-[2.5px] h-[5.5rem] px-3">
            {WAVE_BARS.map((bar) => (
              <motion.div
                key={bar.id}
                className="flex-1 max-w-[5px] rounded-full"
                style={{
                  height: `${bar.height}%`,
                  originY: 1,
                  background: `linear-gradient(to top, rgba(255,255,255,0.5), rgba(255,255,255,0.9))`,
                  opacity: 0.3 + (bar.height / 94) * 0.7,
                }}
                animate={{ scaleY: [0.22, 1, 0.22] }}
                transition={{
                  duration: bar.duration,
                  delay: bar.delay,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            ))}
          </div>
          <p className="mt-4 text-[10px] tracking-[0.22em] uppercase text-white/25 text-center font-medium">
            Voice Analysis Pipeline
          </p>
        </motion.div>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.92 }}
          className="flex flex-col sm:flex-row gap-3 items-center"
        >
          <a
            href="#partnership"
            className="group relative px-8 py-3.5 rounded-xl text-sm font-semibold text-[#1E3A8A] bg-white overflow-hidden transition-all duration-200 hover:shadow-xl hover:shadow-white/20 hover:scale-[1.02] active:scale-[0.98]"
          >
            Join Our Clinical Pilot
          </a>
          <a
            href="#how-it-works"
            className="px-8 py-3.5 rounded-xl text-sm font-medium text-white/80 border border-white/[0.2] hover:border-white/[0.4] hover:text-white hover:bg-white/[0.06] transition-all duration-200"
          >
            See How It Works
          </a>
        </motion.div>

        {/* Legal whisper */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.25 }}
          className="mt-9 text-xs text-white/30 max-w-sm text-center leading-relaxed"
        >
          Preliminary screening aid — not a medical diagnosis.{" "}
          Clinical consultation required for formal evaluation.
        </motion.p>
      </div>

      {/* Scroll nudge */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.7 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 text-white/30"
      >
        <span className="text-[9px] tracking-[0.25em] uppercase font-medium">Scroll</span>
        <motion.div
          animate={{ y: [0, 5, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <ChevronDown size={13} />
        </motion.div>
      </motion.div>
    </section>
  )
}
