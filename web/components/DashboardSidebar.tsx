import Link from "next/link"
import { CheckCircle2, Home, Inbox, MessageSquareText } from "lucide-react"
import LogoutButton from "@/components/LogoutButton"

const navItems = [
  { key: "queue", label: "Queue", href: "/dashboard", icon: Inbox },
  { key: "reviewed", label: "Reviewed", href: "/dashboard?view=reviewed", icon: CheckCircle2 },
  { key: "chat", label: "New screening chat", href: "/explore", icon: MessageSquareText },
  { key: "home", label: "Public site", href: "/", icon: Home },
]

export default function DashboardSidebar({ active, userName }: { active: string; userName: string }) {
  return (
    <aside className="flex flex-row items-center justify-between gap-3 border-b border-[rgba(255,248,242,0.08)] bg-espresso px-4 py-3 text-peach-light lg:sticky lg:top-0 lg:h-[100dvh] lg:w-[216px] lg:shrink-0 lg:flex-col lg:items-stretch lg:justify-start lg:border-b-0 lg:border-r lg:px-3 lg:py-5 xl:w-[232px]">
      <Link href="/" className="flex items-center gap-2.5 lg:mb-7 lg:px-2">
        <span className="grid h-9 w-9 place-items-center rounded-el bg-terra font-display text-base font-semibold text-[#FFF8F2]">
          V
        </span>
        <span className="leading-tight">
          <span className="block font-display text-lg leading-none text-[#FFF8F2]">Vaakya</span>
          <span className="mt-0.5 hidden text-[10px] font-bold uppercase text-[#A99B92] lg:block">
            Clinician workspace
          </span>
        </span>
      </Link>

      <nav className="hidden flex-1 space-y-1 lg:block" aria-label="Dashboard">
        {navItems.map((item) => {
          const isActive = item.key === active
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`flex items-center gap-3 rounded-el px-3 py-2.5 text-sm font-bold transition ${
                isActive
                  ? "bg-[#FFF8F2] text-espresso"
                  : "text-[#D8CCC5] hover:bg-[rgba(255,248,242,0.08)] hover:text-[#FFF8F2]"
              }`}
            >
              <item.icon size={17} />
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Mobile: compact nav */}
      <nav className="flex items-center gap-1 lg:hidden" aria-label="Dashboard">
        {navItems.slice(0, 3).map((item) => {
          const isActive = item.key === active
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-label={item.label}
              className={`grid h-10 w-10 place-items-center rounded-el transition ${
                isActive ? "bg-terra text-[#FFF8F2]" : "text-[#CFC2BA] hover:bg-[rgba(255,248,242,0.07)]"
              }`}
            >
              <item.icon size={17} />
            </Link>
          )
        })}
      </nav>

      <div className="lg:border-t lg:border-[rgba(255,248,242,0.12)] lg:pt-4">
        <div className="hidden items-center gap-3 px-2 pb-3 lg:flex">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-peach text-sm font-extrabold text-terra-deep">
            {userName
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase() ?? "")
              .join("") || "?"}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-[#FFF8F2]">{userName}</span>
            <span className="block text-[11px] text-[#A99B92]">Reviewer</span>
          </span>
        </div>
        <LogoutButton className="flex h-10 w-full items-center justify-center gap-2 rounded-el border border-[rgba(255,248,242,0.2)] px-4 text-sm font-bold text-[#CFC2BA] transition hover:border-[rgba(255,248,242,0.45)] hover:text-[#FFF8F2]" />
      </div>
    </aside>
  )
}
