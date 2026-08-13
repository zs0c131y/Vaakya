import { ArrowUpRight, HeartHandshake, LockKeyhole } from "lucide-react"
import Link from "next/link"
import BrandMark from "@/components/BrandMark"

const links = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Safety & trust", href: "#ethics" },
  { label: "Pilot partners", href: "#partnership" },
  { label: "Begin screening", href: "/explore" },
]

export default function Footer() {
  return (
    <footer className="bg-espresso text-peach-light">
      <div className="shell py-14">
        <div className="grid gap-10 border-b border-[rgba(255,248,242,0.12)] pb-12 lg:grid-cols-[1.4fr_0.6fr_0.7fr]">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <BrandMark className="h-10 w-10" />
              <span className="font-display text-2xl text-[#F8FAFB]">Vaakya</span>
            </Link>
            <p className="mt-5 max-w-md text-sm leading-6 text-[#A9B5BE]">
              Voice-first developmental screening support that turns caregiver observations into a clearer,
              explainable clinician handoff.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-[rgba(255,248,242,0.08)] px-3.5 py-1.5 text-xs font-bold text-peach">
                <HeartHandshake size={13} />
                Consent-led
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] px-3.5 py-1.5 text-xs font-bold text-[#C7D0D7]">
                <LockKeyhole size={13} />
                Private, access-controlled records
              </span>
            </div>
          </div>

          <nav aria-label="Footer">
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#82919D]">Product</h4>
            <ul className="mt-5 space-y-3">
              {links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="text-sm font-semibold text-[#C7D0D7] transition hover:text-white">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#82919D]">Contact</h4>
            <a
              href="mailto:hello@vaakya.ai"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-peach transition hover:text-peach-light"
            >
              hello@vaakya.ai
              <ArrowUpRight size={13} />
            </a>
            <p className="mt-5 text-sm leading-6 text-[#A9B5BE]">
              Clinical and research collaborations for responsible screening workflows.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-6 text-xs font-semibold text-[#82919D] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Vaakya</p>
          <p>Preliminary screening support — no diagnosis or emergency-care function</p>
        </div>
      </div>
    </footer>
  )
}
