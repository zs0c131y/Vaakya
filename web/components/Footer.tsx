import { ArrowUpRight, ShieldCheck } from "lucide-react"

const linkGroups = [
  {
    title: "Platform",
    links: [
      { label: "Challenge", href: "#problem" },
      { label: "Method", href: "#how-it-works" },
      { label: "Ethics", href: "#ethics" },
      { label: "Impact", href: "#impact" },
    ],
  },
  {
    title: "Collaborate",
    links: [
      { label: "Clinical Pilots", href: "#partnership" },
      { label: "Research Programs", href: "#partnership" },
      { label: "Governance", href: "#ethics" },
      { label: "hello@vaakya.ai", href: "mailto:hello@vaakya.ai" },
    ],
  },
]

export default function Footer() {
  return (
    <footer style={{ background: "#0b1120" }}>
      {/* Top section */}
      <div
        className="section-shell py-14"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}
      >
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <a href="#" className="flex items-center gap-2.5">
              <div
                className="grid h-9 w-9 place-items-center rounded-full text-sm font-bold text-white"
                style={{ background: "linear-gradient(135deg, #0e6b64 0%, #22c9b5 100%)" }}
              >
                V
              </div>
              <span className="font-display text-[1.5rem] leading-none tracking-tight text-white">
                Vaakya
              </span>
            </a>
            <p
              className="mt-4 max-w-xs text-sm leading-6"
              style={{ color: "rgba(100,116,139,0.9)" }}
            >
              Explainable voice intelligence for early autism screening support — built for caregiver clarity
              and clinician collaboration.
            </p>
            <div
              className="mt-5 inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs"
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "#6ee7b7",
              }}
            >
              <ShieldCheck size={13} />
              <span className="font-semibold">Ethics-forward research initiative</span>
            </div>

            <div className="mt-5">
              <a
                href="/explore"
                className="inline-flex items-center gap-1.5 text-sm font-semibold transition hover:text-white"
                style={{ color: "#22d3bb" }}
              >
                Open the Assistant
                <ArrowUpRight size={14} />
              </a>
            </div>
          </div>

          {linkGroups.map((group) => (
            <div key={group.title}>
              <h4
                className="text-[10px] font-semibold uppercase tracking-[0.18em]"
                style={{ color: "rgba(100,116,139,0.8)" }}
              >
                {group.title}
              </h4>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-sm text-slate-400/75 transition-colors hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="section-shell py-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs" style={{ color: "rgba(71,85,105,0.75)" }}>
            © {new Date().getFullYear()} Vaakya. All rights reserved.
          </p>
          <p className="max-w-xl text-xs" style={{ color: "rgba(71,85,105,0.75)" }}>
            Preliminary screening support only. Not a medical diagnosis. Formal clinical evaluation is required.
          </p>
        </div>
      </div>
    </footer>
  )
}
