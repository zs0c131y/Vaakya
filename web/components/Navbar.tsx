"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpRight, LogIn, Menu, X } from "lucide-react"

const links = [
  { label: "Why", href: "#problem" },
  { label: "Workflow", href: "#how-it-works" },
  { label: "Governance", href: "#ethics" },
  { label: "Pilot", href: "#partnership" },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6">
      <motion.div
        initial={{ y: -18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45 }}
        className="mx-auto grid h-16 max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-3 rounded-2xl px-3 sm:px-4"
        style={{
          background: scrolled ? "rgba(255,253,248,0.92)" : "rgba(255,253,248,0.78)",
          border: "1px solid var(--line-soft)",
          boxShadow: scrolled ? "0 16px 48px -30px rgba(15,23,42,0.34)" : "none",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          transition: "background 220ms ease, box-shadow 220ms ease",
        }}
      >
        <a href="#" className="flex items-center gap-2.5 rounded-xl px-1">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--brand)] text-sm font-black text-white">
            V
          </span>
          <span className="font-display text-[1.35rem] leading-none text-ink-strong">Vaakya</span>
        </a>

        <nav className="hidden justify-center gap-1 lg:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-4 py-2 text-[13px] font-bold text-ink-body transition hover:bg-brand/8 hover:text-ink-strong"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center justify-end gap-2 lg:flex">
          <a href="/login" className="btn-secondary">
            Sign in
            <LogIn size={15} />
          </a>
          <a href="/explore" className="btn-primary">
            Open assistant
            <ArrowUpRight size={15} />
          </a>
        </div>

        <button
          type="button"
          aria-label="Toggle navigation"
          onClick={() => setOpen((value) => !value)}
          className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-white/70 text-ink-strong lg:hidden"
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="mx-auto mt-2 max-w-7xl rounded-2xl border border-black/10 bg-[#fffdf8] p-3 shadow-soft lg:hidden"
          >
            <div className="grid gap-1">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-4 py-3 text-sm font-bold text-ink-body hover:bg-brand/8"
                >
                  {link.label}
                </a>
              ))}
            </div>
            <a href="/login" onClick={() => setOpen(false)} className="btn-secondary mt-3 w-full">
              Sign in
              <LogIn size={15} />
            </a>
            <a href="/explore" onClick={() => setOpen(false)} className="btn-primary mt-3 w-full">
              Open assistant
              <ArrowUpRight size={15} />
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
