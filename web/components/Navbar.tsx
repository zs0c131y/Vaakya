"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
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
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled
                    ? "py-3 bg-white/90 backdrop-blur-xl shadow-sm border-b border-slate-200/60"
                    : "py-5 bg-transparent"
                }`}
        >
            <div className="max-w-7xl mx-auto flex items-center justify-between px-6">
                {/* Logo */}
                <a
                    href="#"
                    className="text-xl font-black tracking-tight transition-all duration-300"
                    style={{
                        backgroundImage: scrolled
                            ? "linear-gradient(135deg, #1E3A8A 0%, #0F766E 100%)"
                            : "linear-gradient(135deg, #ffffff 0%, #BAE6FD 100%)",
                        WebkitBackgroundClip: "text",
                        backgroundClip: "text",
                        color: "transparent",
                    }}
                >
                    VAAKYA
                </a>

                {/* Desktop links */}
                <nav className="hidden md:flex items-center gap-1">
                    {navLinks.map((link) => (
                        <a
                            key={link.href}
                            href={link.href}
                            className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${scrolled
                                    ? "text-slate-600 hover:text-[#1E3A8A] hover:bg-blue-50/60"
                                    : "text-white/80 hover:text-white hover:bg-white/10"
                                }`}
                        >
                            {link.label}
                        </a>
                    ))}
                    <a
                        href="#partnership"
                        className={`ml-3 px-5 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] ${scrolled
                                ? "text-white shadow-sm hover:shadow-md hover:shadow-blue-900/15"
                                : "text-[#1E3A8A] bg-white hover:bg-white/90 shadow-sm"
                            }`}
                        style={
                            scrolled
                                ? { background: "linear-gradient(135deg, #1E3A8A 0%, #0F766E 100%)" }
                                : undefined
                        }
                    >
                        Get In Touch
                    </a>
                </nav>

                {/* Mobile toggle */}
                <button
                    onClick={() => setMobileOpen(!mobileOpen)}
                    className={`md:hidden p-2 rounded-lg transition-colors ${scrolled
                            ? "text-slate-600 hover:bg-slate-100"
                            : "text-white hover:bg-white/10"
                        }`}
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
