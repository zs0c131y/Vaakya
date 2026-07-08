"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowRight, ChevronRight, Menu, X } from "lucide-react"

const links = [
  { label: "Why Vaakya", href: "#problem" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Safety & trust", href: "#ethics" },
  { label: "Partners", href: "#partnership" },
]

export default function Navbar({
  isAuthenticated = false,
  dashboardHref = "/dashboard",
}: {
  isAuthenticated?: boolean
  dashboardHref?: string
}) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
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
    <header
      className="fixed inset-x-0 top-0 z-50 transition-all duration-200"
      style={{
        background: scrolled ? "rgba(251, 249, 246, 0.92)" : "transparent",
        boxShadow: scrolled ? "0 8px 30px -18px rgba(45, 36, 34, 0.25)" : "none",
        backdropFilter: scrolled ? "blur(12px)" : "none",
        WebkitBackdropFilter: scrolled ? "blur(12px)" : "none",
      }}
    >
      <div className="shell flex h-[72px] items-center justify-between gap-4">
        <a href="#" className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-el bg-terra font-display text-lg font-semibold text-[#FFF8F2] shadow-[0_8px_20px_-10px_rgba(181,80,45,0.8)]">
            V
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block font-display text-[1.4rem] font-semibold leading-none text-espresso">Vaakya</span>
            <span className="mt-0.5 hidden text-[11px] font-semibold text-taupe sm:block">Screening support</span>
          </span>
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-4 py-2 text-sm font-bold text-taupe-dark transition-colors hover:bg-peach-light hover:text-espresso focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terra"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link href={isAuthenticated ? dashboardHref : "/login"} className="link-quiet no-underline hover:underline">
            {isAuthenticated ? "Open dashboard" : "Clinician login"}
          </Link>
          <Link href="/explore" className="btn-primary h-10 px-4">
            Start a screening chat
            <ArrowRight size={15} />
          </Link>
        </div>

        <button
          type="button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="grid h-11 w-11 place-items-center rounded-el border border-line bg-card text-espresso shadow-sm lg:hidden"
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.button
              type="button"
              aria-label="Close navigation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={closeMenu}
              className="fixed inset-0 -z-10 bg-espresso/25 backdrop-blur-[2px] lg:hidden"
            />

            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              className="mx-4 overflow-hidden rounded-card border border-line-faint bg-card shadow-lift lg:hidden"
            >
              <nav aria-label="Mobile primary" className="grid p-2">
                {links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={closeMenu}
                    className="group flex items-center justify-between gap-4 rounded-el px-4 py-3.5 transition hover:bg-peach-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terra"
                  >
                    <span className="text-[15px] font-bold text-espresso">{link.label}</span>
                    <ChevronRight size={16} className="shrink-0 text-taupe transition group-hover:translate-x-0.5 group-hover:text-terra" />
                  </a>
                ))}
              </nav>

              <div className="grid gap-2 border-t border-line-faint bg-oat p-3">
                <Link href="/explore" onClick={closeMenu} className="btn-primary w-full">
                  Start a screening chat
                  <ArrowRight size={15} />
                </Link>
                <Link href={isAuthenticated ? dashboardHref : "/login"} onClick={closeMenu} className="btn-secondary w-full">
                  {isAuthenticated ? "Open dashboard" : "Clinician & partner login"}
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  )
}
