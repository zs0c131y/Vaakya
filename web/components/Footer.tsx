import { ShieldCheck } from "lucide-react"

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
    <footer className="border-t pb-10 pt-16" style={{ borderColor: "var(--line-soft)", background: "rgba(255,255,255,0.42)" }}>
      <div className="section-shell">
        <div className="grid gap-10 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <a href="#" className="font-display text-5xl leading-none tracking-tight text-ink-strong">
              Vaakya
            </a>
            <p className="mt-4 max-w-md text-sm leading-6 text-ink-body">
              Explainable voice intelligence for early autism screening support, built for caregiver clarity and clinician collaboration.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border bg-white px-3 py-2 text-xs" style={{ borderColor: "var(--line-soft)" }}>
              <ShieldCheck size={14} className="text-brand" />
              <span className="font-semibold text-ink-body">Ethics-forward research initiative</span>
            </div>
          </div>

          {linkGroups.map((group) => (
            <div key={group.title}>
              <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">{group.title}</h4>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className="text-sm text-ink-body transition hover:text-ink-strong">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t pt-6 text-xs sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: "var(--line-soft)" }}>
          <p className="text-ink-muted">© {new Date().getFullYear()} Vaakya. All rights reserved.</p>
          <p className="max-w-2xl text-ink-muted">
            Preliminary screening support only. Not a medical diagnosis. Formal clinical evaluation is required.
          </p>
        </div>
      </div>
    </footer>
  )
}
