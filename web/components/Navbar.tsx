"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpRight, ChevronRight, Menu, X } from "lucide-react"
import BrandMark from "@/components/BrandMark"

const links = [
  { label: "Why Vaakya", href: "#problem" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Safety", href: "#ethics" },
  { label: "For partners", href: "#partnership" },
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
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const focusableSelector = "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])"
    const menuButton = menuButtonRef.current
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        setOpen(false)
        return
      }
      if (event.key !== "Tab" || !menuRef.current) return
      const focusable = Array.from(menuRef.current.querySelectorAll<HTMLElement>(focusableSelector))
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKeyDown)
    const frame = requestAnimationFrame(() => menuRef.current?.querySelector<HTMLElement>(focusableSelector)?.focus())
    return () => {
      cancelAnimationFrame(frame)
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", onKeyDown)
      menuButton?.focus()
    }
  }, [open])

  const closeMenu = () => setOpen(false)

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <div
        className={`mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 rounded-[18px] px-3 transition-all duration-200 sm:px-5 ${
          scrolled || open
            ? "border border-white/80 bg-white/90 shadow-[0_16px_45px_-30px_rgba(23,33,43,.48)] backdrop-blur-xl"
            : "border border-transparent bg-transparent"
        }`}
      >
        <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="Vaakya home">
          <BrandMark className="h-10 w-10" />
          <span className="min-w-0 leading-tight">
            <span className="block font-display text-[1.35rem] font-semibold leading-none text-espresso">Vaakya</span>
            <span className="mt-1 hidden text-[9px] font-extrabold uppercase tracking-[0.16em] text-taupe sm:block">
              Screening support
            </span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-3.5 py-2 text-[13px] font-extrabold text-taupe-dark transition-colors hover:bg-oat-deep hover:text-espresso"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <Link
            href={isAuthenticated ? dashboardHref : "/login"}
            className="inline-flex h-10 items-center px-3 text-[13px] font-extrabold text-taupe-dark transition hover:text-espresso"
          >
            {isAuthenticated ? "Open workspace" : "Reviewer sign in"}
          </Link>
          <Link href="/explore" className="btn-primary h-10 px-4">
            Begin screening
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen((value) => !value)}
          className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-white text-espresso shadow-sm lg:hidden"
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
              className="fixed inset-0 -z-10 bg-espresso/30 backdrop-blur-[2px] lg:hidden"
            />

            <motion.div
              ref={menuRef}
              id="mobile-navigation"
              initial={{ opacity: 0, y: -8, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.985 }}
              transition={{ duration: 0.17 }}
              className="mx-auto mt-2 max-w-[calc(80rem-1.5rem)] overflow-hidden rounded-[18px] border border-white/90 bg-white shadow-lift lg:hidden"
            >
              <nav aria-label="Mobile primary" className="grid p-2">
                {links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={closeMenu}
                    className="group flex items-center justify-between gap-4 rounded-xl px-4 py-3.5 transition hover:bg-oat"
                  >
                    <span className="text-sm font-extrabold text-espresso">{link.label}</span>
                    <ChevronRight size={16} className="shrink-0 text-taupe transition group-hover:translate-x-0.5 group-hover:text-terra" />
                  </a>
                ))}
              </nav>

              <div className="grid gap-2 border-t border-line-faint bg-oat p-3 sm:grid-cols-2">
                <Link href="/explore" onClick={closeMenu} className="btn-primary w-full">
                  Begin screening
                  <ArrowUpRight size={15} />
                </Link>
                <Link href={isAuthenticated ? dashboardHref : "/login"} onClick={closeMenu} className="btn-secondary w-full">
                  {isAuthenticated ? "Open workspace" : "Reviewer sign in"}
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  )
}
