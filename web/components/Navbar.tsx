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
    const onScroll = () => setScrolled(window.scrollY > 18)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-5 pt-4 sm:px-6 lg:px-8">
      <div
        className="mx-auto w-full max-w-6xl overflow-hidden rounded-[var(--radius-xl)] px-4 sm:px-6"
        style={{
          border: "1px solid var(--line-soft)",
          background: scrolled ? "rgba(255, 255, 255, 0.88)" : "rgba(255, 255, 255, 0.62)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          boxShadow: scrolled ? "var(--shadow-soft)" : "0 8px 32px -16px rgba(17, 28, 46, 0.18)",
          transition: "all 260ms ease",
        }}
      >
        <div className="grid h-16 grid-cols-[auto_1fr_auto] items-center gap-3">
          <a href="#" className="inline-flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand text-sm font-semibold text-white">V</span>
            <span className="font-display text-[1.35rem] leading-none tracking-tight text-ink-strong">Vaakya</span>
          </a>

          <nav className="hidden items-center justify-center gap-1 xl:flex">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex h-9 items-center rounded-full px-4 text-[13px] font-semibold text-ink-body transition hover:bg-brand/8 hover:text-ink-strong"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center justify-end gap-2 lg:flex">
            <a href="/explore" className="btn-secondary h-9 px-4 text-[13px]">
              Open Assistant
            </a>
            <a href="#partnership" className="btn-primary h-9 gap-1.5 px-4 text-[13px]">
              Contact Team
              <ArrowUpRight size={15} />
            </a>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setOpen((prev) => !prev)}
            className="grid h-9 w-9 place-items-center justify-self-end rounded-full lg:hidden"
            style={{ border: "1px solid var(--line-soft)", background: "rgba(255, 255, 255, 0.7)" }}
          >
            {open ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="mx-auto mt-2 w-full max-w-6xl overflow-hidden p-4 lg:hidden"
            style={{
              border: "1px solid var(--line-soft)",
              borderRadius: "var(--radius-xl)",
              background: "rgba(255, 255, 255, 0.9)",
              backdropFilter: "blur(18px)",
              boxShadow: "var(--shadow-soft)",
            }}
          >
            <div className="grid gap-1">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="inline-flex h-11 items-center rounded-xl px-4 text-sm font-semibold text-ink-body transition hover:bg-brand/8"
                >
                  {link.label}
                </a>
              ))}
            </div>
            <div className="mt-3 grid gap-2">
              <a href="/explore" onClick={() => setOpen(false)} className="btn-secondary w-full">
                Open Assistant
              </a>
              <a href="#partnership" onClick={() => setOpen(false)} className="btn-primary w-full">
                Contact Team
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
