"use client"

import { useState, useEffect } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Menu, X } from "lucide-react"

const navLinks = [
    { label: "Problem", href: "#problem" },
    { label: "How It Works", href: "#how-it-works" },
    { label: "Ethics", href: "#ethics" },
    { label: "Impact", href: "#impact" },
    { label: "Partner", href: "#partnership" },
]

export default function Navbar() {
    const [scrolled, setScrolled] = useState(false)
    const [mobileOpen, setMobileOpen] = useState(false)

    useEffect(() => {
        const handler = () => setScrolled(window.scrollY > 60)
        handler()
        window.addEventListener("scroll", handler, { passive: true })
        return () => window.removeEventListener("scroll", handler)
    }, [])

    return (
        <motion.header
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 left-0 right-0 z-50"
        >
            {/* Background panel — opacity fade-in on scroll */}
            <div
                className="absolute inset-0 bg-white/90 backdrop-blur-xl border-b border-slate-200/50"
                style={{
                    boxShadow: "0 1px 12px rgba(30,58,138,0.06)",
                    opacity: scrolled ? 1 : 0,
                    transition: "opacity 0.35s ease",
                }}
            />

            <div
                className="relative max-w-7xl mx-auto flex items-center justify-between px-6"
                style={{
                    paddingTop: scrolled ? "0.75rem" : "1.25rem",
                    paddingBottom: scrolled ? "0.75rem" : "1.25rem",
                    transition: "padding 0.35s ease",
                }}
            >
                {/* Logo — two overlapping texts cross-fade */}
                <a href="#" className="relative text-xl font-black tracking-tight select-none">
                    {/* Dark (scrolled) logo */}
                    <span
                        style={{
                            backgroundImage: "linear-gradient(135deg, #1E3A8A 0%, #0F766E 100%)",
                            WebkitBackgroundClip: "text",
                            backgroundClip: "text",
                            color: "transparent",
                            opacity: scrolled ? 1 : 0,
                            transition: "opacity 0.35s ease",
                            display: "block",
                        }}
                    >
                        VAAKYA
                    </span>
                    {/* Light (hero) logo */}
                    <span
                        style={{
                            backgroundImage: "linear-gradient(135deg, #ffffff 0%, #BAE6FD 100%)",
                            WebkitBackgroundClip: "text",
                            backgroundClip: "text",
                            color: "transparent",
                            opacity: scrolled ? 0 : 1,
                            transition: "opacity 0.35s ease",
                            position: "absolute",
                            inset: 0,
                        }}
                    >
                        VAAKYA
                    </span>
                </a>

                {/* Desktop links */}
                <nav className="hidden md:flex items-center gap-1">
                    {navLinks.map((link) => (
                        <a
                            key={link.href}
                            href={link.href}
                            className="px-4 py-2 text-sm font-medium rounded-lg"
                            style={{
                                color: scrolled ? "#475569" : "rgba(255,255,255,0.82)",
                                transition: "color 0.35s ease, background-color 0.2s ease",
                            }}
                            onMouseEnter={(e) => {
                                ; (e.currentTarget as HTMLAnchorElement).style.backgroundColor = scrolled
                                    ? "rgba(239,246,255,0.7)"
                                    : "rgba(255,255,255,0.1)"
                                    ; (e.currentTarget as HTMLAnchorElement).style.color = scrolled
                                        ? "#1E3A8A"
                                        : "#ffffff"
                            }}
                            onMouseLeave={(e) => {
                                ; (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "transparent"
                                    ; (e.currentTarget as HTMLAnchorElement).style.color = scrolled
                                        ? "#475569"
                                        : "rgba(255,255,255,0.82)"
                            }}
                        >
                            {link.label}
                        </a>
                    ))}

                    {/* CTA — single element, solid-color transitions */}
                    <a
                        href="#partnership"
                        className="ml-3 px-5 rounded-xl text-sm font-semibold"
                        style={{
                            paddingTop: "0.625rem",
                            paddingBottom: "0.625rem",
                            backgroundColor: scrolled ? "#1E3A8A" : "#ffffff",
                            color: scrolled ? "#ffffff" : "#1E3A8A",
                            boxShadow: scrolled
                                ? "0 2px 12px rgba(30,58,138,0.22)"
                                : "0 1px 8px rgba(0,0,0,0.1)",
                            transition: "background-color 0.35s ease, color 0.35s ease, box-shadow 0.35s ease",
                            whiteSpace: "nowrap",
                        }}
                    >
                        Get In Touch
                    </a>
                </nav>

                {/* Mobile toggle */}
                <button
                    onClick={() => setMobileOpen(!mobileOpen)}
                    className="md:hidden p-2 rounded-lg transition-colors duration-200"
                    style={{ color: scrolled ? "#475569" : "#ffffff" }}
                    aria-label="Toggle menu"
                >
                    {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
            </div>

            {/* Mobile Menu */}
            <AnimatePresence>
                {mobileOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className="md:hidden overflow-hidden bg-white/95 backdrop-blur-xl border-t border-slate-100"
                    >
                        <div className="px-6 py-4 flex flex-col gap-1">
                            {navLinks.map((link) => (
                                <a
                                    key={link.href}
                                    href={link.href}
                                    onClick={() => setMobileOpen(false)}
                                    className="px-4 py-3 text-sm font-medium text-slate-600 hover:text-[#1E3A8A] rounded-lg hover:bg-blue-50/60 transition-colors"
                                >
                                    {link.label}
                                </a>
                            ))}
                            <a
                                href="#partnership"
                                onClick={() => setMobileOpen(false)}
                                className="mt-2 px-5 py-3 text-sm font-semibold text-white rounded-xl text-center"
                                style={{ background: "linear-gradient(135deg, #1E3A8A 0%, #0F766E 100%)" }}
                            >
                                Get In Touch
                            </a>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.header>
    )
}
