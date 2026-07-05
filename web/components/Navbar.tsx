"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowRight, ChevronRight, LogIn, Menu, ShieldCheck, Sparkles, X } from "lucide-react"

const links = [
  { label: "Why Vaakya", href: "#problem", detail: "Screening gap" },
  { label: "How it works", href: "#how-it-works", detail: "Caregiver workflow" },
  { label: "Safety", href: "#ethics", detail: "Consent and review" },
  { label: "Partners", href: "#partnership", detail: "Pilot collaboration" },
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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }

    document.body.style.overflow = open ? "hidden" : ""
    window.addEventListener("keydown", onKeyDown)

    return () => {
      document.body.style.overflow = ""
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  const closeMenu = () => setOpen(false)

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <motion.div
        initial={{ y: -18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45 }}
        className="mx-auto grid h-[68px] max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-3 rounded-[1.35rem] px-3 sm:px-4"
        style={{
          background: scrolled ? "rgba(255,253,248,0.95)" : "rgba(255,253,248,0.82)",
          border: scrolled ? "1px solid rgba(17, 24, 39, 0.13)" : "1px solid rgba(17, 24, 39, 0.09)",
          boxShadow: scrolled ? "0 18px 52px -34px rgba(15,23,42,0.42)" : "0 10px 34px -34px rgba(15,23,42,0.28)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          transition: "background 220ms ease, border-color 220ms ease, box-shadow 220ms ease",
        }}
      >
        <a href="#" className="group flex min-w-0 items-center gap-3 rounded-2xl px-1.5 py-1.5">
          <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-2xl bg-[var(--brand)] text-sm font-extrabold text-white shadow-[0_14px_28px_-20px_rgba(8,117,111,0.9)]">
            <span className="absolute inset-x-0 top-0 h-1/2 bg-white/10" />
            <span className="relative">V</span>
          </span>
          <span className="min-w-0">
            <span className="block font-display text-2xl font-medium leading-none text-ink-strong sm:text-[1.7rem]">Vaakya</span>
            <span className="mt-1 hidden text-[11px] font-bold leading-none text-ink-muted sm:block">
              Screening support
            </span>
          </span>
        </a>

        <nav aria-label="Primary" className="hidden justify-center gap-1 lg:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="group relative rounded-full px-4 py-2 text-sm font-bold text-ink-body transition hover:bg-brand/10 hover:text-ink-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {link.label}
              <span className="absolute inset-x-4 -bottom-1 hidden h-0.5 scale-x-0 rounded-full bg-brand transition group-hover:scale-x-100 group-focus-visible:scale-x-100 lg:block" />
            </a>
          ))}
        </nav>

        <div className="hidden items-center justify-end gap-2 lg:flex">
          <Link href="/login" className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold text-ink-body transition hover:bg-black/[0.04] hover:text-ink-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            Sign in
            <LogIn size={15} />
          </Link>
          <Link href="/explore" className="btn-primary pr-4">
            Open assistant
            <ArrowRight size={15} />
          </Link>
        </div>

        <button
          type="button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="grid h-11 w-11 place-items-center rounded-2xl border border-black/10 bg-white/75 text-ink-strong shadow-sm transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:hidden"
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </motion.div>

      <AnimatePresence>
        {open && (
          <>
            <motion.button
              type="button"
              aria-label="Close navigation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={closeMenu}
              className="fixed inset-0 -z-10 bg-slate-950/20 backdrop-blur-[2px] lg:hidden"
            />

            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="mx-auto mt-2 max-w-7xl overflow-hidden rounded-[1.35rem] border border-black/10 bg-[#fffdf8] shadow-soft lg:hidden"
            >
              <div className="border-b border-black/10 px-5 py-4">
                <div className="flex items-center gap-2 text-xs font-bold text-brand">
                  <ShieldCheck size={14} />
                  Consent-led screening support
                </div>
              </div>

              <nav aria-label="Mobile primary" className="grid p-2">
                {links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={closeMenu}
                    className="group flex items-center justify-between gap-4 rounded-2xl px-4 py-3 transition hover:bg-brand/8 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <span>
                      <span className="block text-sm font-extrabold text-ink-strong">{link.label}</span>
                      <span className="mt-0.5 block text-xs font-medium text-ink-muted">{link.detail}</span>
                    </span>
                    <ChevronRight size={16} className="shrink-0 text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-brand" />
                  </a>
                ))}
              </nav>

              <div className="grid gap-2 border-t border-black/10 bg-black/[0.018] p-3">
                <Link href="/explore" onClick={closeMenu} className="btn-primary w-full">
                  Open assistant
                  <Sparkles size={15} />
                </Link>
                <Link href="/login" onClick={closeMenu} className="btn-secondary w-full bg-white">
                  Sign in
                  <LogIn size={15} />
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  )
}
