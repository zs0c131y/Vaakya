"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpRight, Menu, X } from "lucide-react"

const links = [
  { label: "Challenge", href: "#problem" },
  { label: "Method", href: "#how-it-works" },
  { label: "Ethics", href: "#ethics" },
  { label: "Impact", href: "#impact" },
  { label: "Partner", href: "#partnership" },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-5 pt-4 sm:px-6 lg:px-8">
      <div
        className="mx-auto w-full max-w-6xl overflow-hidden rounded-[var(--radius-xl)] px-4 sm:px-6"
        style={{
          border: scrolled ? "1px solid rgba(23,32,48,0.12)" : "1px solid rgba(255,255,255,0.12)",
          background: scrolled
            ? "rgba(255,255,255,0.9)"
            : "rgba(11,17,32,0.65)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          boxShadow: scrolled ? "0 8px 40px -16px rgba(17,28,46,0.18)" : "none",
          transition: "all 300ms ease",
        }}
      >
        <div className="grid h-16 grid-cols-[auto_1fr_auto] items-center gap-3">
          {/* Logo */}
          <a href="#" className="inline-flex items-center gap-2.5">
            <div
              className="grid h-9 w-9 place-items-center rounded-full text-sm font-bold text-white"
              style={{ background: "linear-gradient(135deg, #0e6b64 0%, #22c9b5 100%)" }}
            >
              V
            </div>
            <span
              className="font-display text-[1.3rem] leading-none tracking-tight transition-colors"
              style={{ color: scrolled ? "var(--ink-strong)" : "#fff" }}
            >
              Vaakya
            </span>
          </a>

          {/* Desktop nav */}
          <nav className="hidden items-center justify-center gap-0.5 xl:flex">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex h-9 items-center rounded-full px-4 text-[13px] font-semibold transition"
                style={{
                  color: scrolled ? "var(--ink-body)" : "rgba(203,213,225,0.85)",
                }}
                onMouseEnter={(e) => {
                  ;(e.currentTarget as HTMLElement).style.background = scrolled
                    ? "rgba(14,107,100,0.08)"
                    : "rgba(255,255,255,0.1)"
                  ;(e.currentTarget as HTMLElement).style.color = scrolled ? "var(--ink-strong)" : "#fff"
                }}
                onMouseLeave={(e) => {
                  ;(e.currentTarget as HTMLElement).style.background = "transparent"
                  ;(e.currentTarget as HTMLElement).style.color = scrolled
                    ? "var(--ink-body)"
                    : "rgba(203,213,225,0.85)"
                }}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop CTAs */}
          <div className="hidden items-center justify-end gap-2 lg:flex">
            <a
              href="/explore"
              className="inline-flex h-9 items-center rounded-full border px-4 text-[13px] font-semibold transition"
              style={{
                borderColor: scrolled ? "var(--line-strong)" : "rgba(255,255,255,0.15)",
                color: scrolled ? "var(--ink-strong)" : "rgba(255,255,255,0.8)",
                background: scrolled ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.06)",
              }}
            >
              Open Assistant
            </a>
            <a
              href="#partnership"
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold text-white transition"
              style={{
                background: "linear-gradient(135deg, #0e6b64 0%, #22c9b5 100%)",
                boxShadow: "0 4px 16px -6px rgba(14,107,100,0.55)",
              }}
            >
              Contact Team
              <ArrowUpRight size={14} />
            </a>
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setOpen((prev) => !prev)}
            className="grid h-9 w-9 place-items-center justify-self-end rounded-full transition lg:hidden"
            style={{
              border: scrolled ? "1px solid var(--line-soft)" : "1px solid rgba(255,255,255,0.15)",
              background: scrolled ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.08)",
              color: scrolled ? "var(--ink-strong)" : "#fff",
            }}
          >
            {open ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
            className="mx-auto mt-2 w-full max-w-6xl overflow-hidden p-4 lg:hidden"
            style={{
              border: "1px solid rgba(23,32,48,0.12)",
              borderRadius: "var(--radius-xl)",
              background: "rgba(255,255,255,0.95)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              boxShadow: "0 24px 60px -20px rgba(17,28,46,0.2)",
            }}
          >
            <div className="grid gap-1">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="inline-flex h-11 items-center rounded-xl px-4 text-sm font-semibold text-ink-body transition hover:bg-brand/8 hover:text-ink-strong"
                >
                  {link.label}
                </a>
              ))}
            </div>
            <div className="mt-3 grid gap-2">
              <a href="/explore" onClick={() => setOpen(false)} className="btn-secondary w-full">
                Open Assistant
              </a>
              <a href="#partnership" onClick={() => setOpen(false)} className="btn-primary w-full gap-2">
                Contact Team
                <ArrowUpRight size={15} />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
