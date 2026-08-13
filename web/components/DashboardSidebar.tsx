"use client"

import Link from "next/link"
import { ClipboardCheck, Inbox, LogOut, Plus, Settings } from "lucide-react"
import BrandMark from "@/components/BrandMark"
import { useLogout } from "@/components/LogoutButton"
import { avatarColorStyle } from "@/lib/avatar-colors"
import {
  Sidebar,
  SidebarDivider,
  SidebarFade,
  SidebarFooter,
  SidebarHeader,
  SidebarItem,
  SidebarNav,
  SidebarToggle,
  useSidebarCollapse,
} from "@/components/sidebar"

const navItems = [
  { key: "queue", label: "Screening queue", href: "/dashboard", icon: Inbox },
  { key: "reviewed", label: "Reviewed sessions", href: "/dashboard?view=reviewed", icon: ClipboardCheck },
  { key: "settings", label: "Profile & settings", href: "/settings", icon: Settings },
]

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  )
}

export default function DashboardSidebar({ active, userName, avatarColor }: { active: string; userName: string; avatarColor?: string }) {
  const { collapsed, toggle, ready } = useSidebarCollapse("dashboard:sidebar")
  const logout = useLogout()

  return (
    <Sidebar
      collapsed={collapsed}
      ready={ready}
      toggle={toggle}
      mobile="bar"
      expandedWidth={248}
      className="border-b border-[rgba(255,248,242,0.08)] lg:border-b-0 lg:border-r"
    >
      <SidebarHeader mark={<BrandMark className="h-9 w-9" />} title="Vaakya" subtitle="Clinician workspace" />

      <SidebarDivider />
      <SidebarToggle />
      <SidebarDivider />

      <div className="hidden lg:block">
        <SidebarItem icon={Plus} label="New screening" href="/explore" tone="accent" />
      </div>

      <SidebarNav label="Workspace" className="mt-4">
        {navItems.map((item) => (
          <SidebarItem
            key={item.key}
            icon={item.icon}
            label={item.label}
            href={item.href}
            active={item.key === active}
          />
        ))}
      </SidebarNav>

      {/* Mobile: compact icon nav */}
      <nav className="flex shrink-0 items-center gap-1 lg:hidden" aria-label="Dashboard">
        {[...navItems, { key: "chat", label: "New screening", href: "/explore", icon: Plus }].map((item) => {
          const isActive = item.key === active
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-label={item.label}
              className={`grid h-10 w-10 place-items-center rounded-el transition ${
                isActive ? "bg-terra text-white" : "text-[#C7D0D7] hover:bg-white/[0.07]"
              }`}
            >
              <item.icon size={17} />
            </Link>
          )
        })}
      </nav>

      <div className="hidden lg:mt-auto lg:block">
        <SidebarFooter>
          {collapsed ? (
            <>
              <Link href="/settings" aria-label="Open profile and settings" className="flex h-11 w-full items-center rounded-el transition hover:bg-[rgba(255,248,242,0.07)]">
                <span className="sb-cell">
                  <span className="grid h-9 w-9 place-items-center rounded-full text-sm font-extrabold" style={avatarColorStyle(avatarColor)}>
                    {initials(userName)}
                  </span>
                </span>
                <SidebarFade className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-white">{userName}</span>
                  <span className="block text-[11px] text-[#A9B5BE]">Account settings</span>
                </SidebarFade>
              </Link>
              <SidebarItem outlined icon={LogOut} label="Sign out" tone="danger" onClick={logout} />
            </>
          ) : (
            <div className="flex w-full items-center gap-2">
              <Link href="/settings" aria-label="Open profile and settings" className="flex h-11 min-w-0 flex-1 items-center rounded-el transition hover:bg-[rgba(255,248,242,0.07)]">
                <span className="sb-cell">
                  <span className="grid h-9 w-9 place-items-center rounded-full text-sm font-extrabold" style={avatarColorStyle(avatarColor)}>
                    {initials(userName)}
                  </span>
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-white">{userName}</span>
                  <span className="block truncate text-[11px] text-[#A9B5BE]">Account settings</span>
                </div>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-el border border-white/20 px-2.5 text-xs font-bold text-[#C7D0D7] transition hover:border-crimson hover:text-[#F3B1B8]"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          )}
        </SidebarFooter>
      </div>

      <div className="flex shrink-0 items-center gap-2 lg:hidden">
        <button type="button" onClick={logout} aria-label="Sign out" className="flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-el border border-white/20 px-3 text-sm font-bold text-[#C7D0D7] transition hover:border-white/45 hover:text-white">
          <LogOut size={15} />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </Sidebar>
  )
}
