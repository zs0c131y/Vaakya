import { ArrowUpRight, LockKeyhole, ShieldCheck } from "lucide-react"

const links = [
  { label: "Workflow", href: "#how-it-works" },
  { label: "Governance", href: "#ethics" },
  { label: "Pilot partners", href: "#partnership" },
  { label: "Assistant", href: "/explore" },
]

export default function Footer() {
  return (
    <footer className="bg-[#101828] text-white">
      <div className="section-shell py-12">
        <div className="grid gap-8 border-b border-white/10 pb-10 lg:grid-cols-[1.3fr_0.7fr_0.7fr]">
          <div>
            <a href="#" className="inline-flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-sm font-black">V</span>
              <span className="font-display text-2xl">Vaakya</span>
            </a>
            <p className="mt-4 max-w-lg text-sm leading-6 text-slate-400">
              A research prototype for explainable, voice-first early ASD screening support. Not a medical
              diagnosis. Formal evaluation must come from qualified clinicians.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-emerald-200">
                <ShieldCheck size={13} />
                Consent-led
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-300">
                <LockKeyhole size={13} />
                Encryption and RBAC roadmap
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-[11px] font-black uppercase tracking-[0.14em] text-slate-500">Product</h4>
            <ul className="mt-4 space-y-3">
              {links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="text-sm text-slate-400 transition hover:text-white">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-black uppercase tracking-[0.14em] text-slate-500">Contact</h4>
            <a href="mailto:hello@vaakya.ai" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-emerald-200">
              hello@vaakya.ai
              <ArrowUpRight size={14} />
            </a>
            <p className="mt-4 text-sm leading-6 text-slate-400">
              Clinical and research pilots only until validation work is complete.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Vaakya.</p>
          <p>Preliminary screening support. No diagnosis or emergency-care function.</p>
        </div>
      </div>
    </footer>
  )
}
