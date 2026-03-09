"use client"

import { motion } from "framer-motion"
import { ArrowRight, AudioLines, Microscope, ShieldCheck } from "lucide-react"

const previewRows = [
  { label: "Age + context captured", value: "2y 8m, male, home setting" },
  { label: "Mapped indicators", value: "ISAA #7, #17, #30" },
  { label: "Output style", value: "Explainable, non-diagnostic guidance" },
]

const trustMetrics = [
  { value: "6", label: "ISAA Domains Covered" },
  { value: "40", label: "Behavioral Items Tracked" },
  { value: "100%", label: "Explainable Narrative Output" },
]

export default function Hero() {
  return (
    <section className="relative overflow-hidden pb-24 pt-36 sm:pb-28 sm:pt-40">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-mesh" />
      <div className="pointer-events-none absolute left-1/2 top-12 -z-10 h-[460px] w-[760px] -translate-x-1/2 rounded-full bg-brand/10 blur-[90px]" />

      <div className="section-shell">
        <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="section-kicker">
              <span className="inline-block h-2 w-2 rounded-full bg-brand animate-pulse-ring" />
              Early Support Intelligence
            </span>
            <h1 className="section-title mt-6 max-w-3xl">
              Explainable Autism Screening Support,
              <span className="block text-brand">Designed for Real Caregiver Conversations</span>
            </h1>
            <p className="section-lead">
              Vaakya converts natural caregiver descriptions into structured ISAA-aligned observations,
              giving families and clinicians a transparent first layer of screening support.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a href="/explore" className="btn-primary gap-2">
                Try the Assistant
                <ArrowRight size={16} />
              </a>
              <a href="#how-it-works" className="btn-secondary">
                See the Methodology
              </a>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {trustMetrics.map((item) => (
                <div key={item.label} className="panel-soft px-4 py-4">
                  <div className="font-display text-2xl text-ink-strong">{item.value}</div>
                  <div className="mt-1 text-xs uppercase tracking-[0.14em] text-ink-muted">{item.label}</div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="panel relative overflow-hidden p-6 sm:p-8"
          >
            <div className="absolute right-5 top-5 rounded-full bg-signal-soft px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-signal">
              Research Preview
            </div>

            <div className="mt-10 space-y-4">
              <div className="panel-soft p-4">
                <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.13em] text-ink-muted">
                  <AudioLines size={14} className="text-brand" />
                  Caregiver Input
                </div>
                <p className="text-sm leading-6 text-ink-body">
                  "He plays alone for long periods, repeats the same phrases, and gets upset when routines
                  change."
                </p>
              </div>

              {previewRows.map((row) => (
                <div key={row.label} className="flex items-start justify-between gap-4 border-b pb-3" style={{ borderColor: "var(--line-soft)" }}>
                  <p className="text-xs uppercase tracking-[0.12em] text-ink-muted">{row.label}</p>
                  <p className="max-w-[55%] text-right text-sm font-medium text-ink-strong">{row.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="panel-soft flex items-center gap-2 px-3 py-3 text-xs font-medium text-ink-body">
                <ShieldCheck size={15} className="text-brand" />
                Safety-first
              </div>
              <div className="panel-soft flex items-center gap-2 px-3 py-3 text-xs font-medium text-ink-body">
                <Microscope size={15} className="text-brand" />
                Clinically aligned
              </div>
              <div className="panel-soft flex items-center gap-2 px-3 py-3 text-xs font-medium text-ink-body">
                <AudioLines size={15} className="text-brand" />
                Speech-native
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
