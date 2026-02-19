import { Shield } from "lucide-react"

const footerLinks = [
    {
        title: "Project",
        links: [
            { label: "How It Works", href: "#how-it-works" },
            { label: "Differentiators", href: "#" },
            { label: "Ethics", href: "#ethics" },
            { label: "Impact", href: "#impact" },
        ],
    },
    {
        title: "Research",
        links: [
            { label: "Methodology", href: "#" },
            { label: "Publications", href: "#" },
            { label: "Datasets", href: "#" },
            { label: "Collaborate", href: "#partnership" },
        ],
    },
    {
        title: "Legal",
        links: [
            { label: "Privacy Policy", href: "#" },
            { label: "Terms of Use", href: "#" },
            { label: "Data Governance", href: "#" },
            { label: "IEC Compliance", href: "#" },
        ],
    },
]

export default function Footer() {
    return (
        <footer className="pt-16 pb-8 px-6 bg-[#1E293B]">
            <div className="max-w-7xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr_1fr_1fr] gap-10 mb-12">
                    {/* Brand Column */}
                    <div>
                        <a
                            href="#"
                            className="text-2xl font-black tracking-tight"
                            style={{
                                backgroundImage: "linear-gradient(135deg, #93C5FD 0%, #5EEAD4 100%)",
                                WebkitBackgroundClip: "text",
                                backgroundClip: "text",
                                color: "transparent",
                            }}
                        >
                            VAAKYA
                        </a>
                        <p className="mt-4 text-sm text-slate-400 leading-relaxed max-w-[260px]">
                            Explainable Voice AI for early Autism Spectrum Disorder screening,
                            designed for Indian contexts.
                        </p>
                        <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
                            <Shield size={12} className="text-emerald-400" />
                            <span>IEC-Compliant Research Project</span>
                        </div>
                    </div>

                    {/* Link Columns */}
                    {footerLinks.map((group) => (
                        <div key={group.title}>
                            <h4 className="text-xs font-bold tracking-[0.15em] uppercase text-slate-300 mb-4">
                                {group.title}
                            </h4>
                            <ul className="space-y-2.5">
                                {group.links.map((link) => (
                                    <li key={link.label}>
                                        <a
                                            href={link.href}
                                            className="text-sm text-slate-400 hover:text-white transition-colors duration-200"
                                        >
                                            {link.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Divider */}
                <div className="h-px bg-slate-700/50 mb-6" />

                {/* Bottom Row */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-xs text-slate-500">
                        &copy; {new Date().getFullYear()} VAAKYA. All rights reserved.
                    </p>
                    <p className="text-xs text-slate-500 text-center max-w-lg leading-relaxed">
                        Preliminary screening aid — not a medical diagnosis. Clinical consultation
                        is recommended for formal evaluation of Autism Spectrum Disorder.
                    </p>
                </div>
            </div>
        </footer>
    )
}
