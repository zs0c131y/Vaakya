import { ArrowUpRight, HeartHandshake, LockKeyhole } from "lucide-react"

const links = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Safety & trust", href: "#ethics" },
  { label: "Pilot partners", href: "#partnership" },
  { label: "Screening assistant", href: "/explore" },
]

export default function Footer() {
  return (
    <footer className="bg-espresso text-peach-light">
      <div className="shell py-14">
        <div className="grid gap-10 border-b border-[rgba(255,248,242,0.12)] pb-12 lg:grid-cols-[1.4fr_0.6fr_0.7fr]">
          <div>
            <a href="#" className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-el bg-terra font-display text-lg font-semibold text-[#FFF8F2]">
                V
              </span>
              <span className="font-display text-2xl text-[#FFF8F2]">Vaakya</span>
            </a>
            <p className="mt-5 max-w-md text-sm leading-6 text-[#B4A79F]">
              Explainable, voice-first early ASD screening support. Not a medical diagnosis — formal
              evaluation must come from qualified clinicians.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-[rgba(255,248,242,0.08)] px-3.5 py-1.5 text-xs font-bold text-peach">
                <HeartHandshake size={13} />
                Consent-led
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-[rgba(255,248,242,0.08)] px-3.5 py-1.5 text-xs font-bold text-[#CFC2BA]">
                <LockKeyhole size={13} />
                Private, access-controlled records
              </span>
            </div>
          </div>

          <nav aria-label="Footer">
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#8D7F77]">Product</h4>
            <ul className="mt-5 space-y-3">
              {links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="text-sm font-semibold text-[#CFC2BA] transition hover:text-[#FFF8F2]">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#8D7F77]">Contact</h4>
            <a
              href="mailto:hello@vaakya.ai"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-peach transition hover:text-peach-light"
            >
              hello@vaakya.ai
              <ArrowUpRight size={13} />
            </a>
            <p className="mt-5 text-sm leading-6 text-[#B4A79F]">
              Clinical and research collaborations for responsible screening workflows.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-6 text-xs font-semibold text-[#8D7F77] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Vaakya</p>
          <p>Preliminary screening support — no diagnosis or emergency-care function</p>
        </div>
      </div>
    </footer>
  )
}
