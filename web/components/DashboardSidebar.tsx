"use client"

import Link from "next/link"
import { Inbox, LogOut, Plus, Settings } from "lucide-react"
import BrandMark from "@/components/BrandMark"
import { useLogout } from "@/components/LogoutButton"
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

export default function DashboardSidebar({ active, userName }: { active: string; userName: string }) {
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

      <SidebarItem icon={Plus} label="New screening" href="/explore" tone="accent" />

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
                isActive ? "bg-terra text-[#FFF8F2]" : "text-[#CFC2BA] hover:bg-[rgba(255,248,242,0.07)]"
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
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-peach text-sm font-extrabold text-terra-deep">
                    {initials(userName)}
                  </span>
                </span>
                <SidebarFade className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-[#FFF8F2]">{userName}</span>
                  <span className="block text-[11px] text-[#A99B92]">Account settings</span>
                </SidebarFade>
              </Link>
              <SidebarItem outlined icon={LogOut} label="Sign out" tone="danger" onClick={logout} />
            </>
          ) : (
            <div className="flex w-full items-center gap-2">
              <Link href="/settings" aria-label="Open profile and settings" className="flex h-11 min-w-0 flex-1 items-center rounded-el transition hover:bg-[rgba(255,248,242,0.07)]">
                <span className="sb-cell">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-peach text-sm font-extrabold text-terra-deep">
                    {initials(userName)}
                  </span>
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-[#FFF8F2]">{userName}</span>
                  <span className="block truncate text-[11px] text-[#A99B92]">Account settings</span>
                </div>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-el border border-[rgba(255,248,242,0.2)] px-2.5 text-xs font-bold text-[#CFC2BA] transition hover:border-crimson hover:text-[#FFB4A6]"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          )}
        </SidebarFooter>
      </div>

      <div className="flex shrink-0 items-center gap-2 lg:hidden">
        <Link href="/settings" aria-label="Profile and settings" className="grid h-10 w-10 place-items-center rounded-el border border-[rgba(255,248,242,0.2)] text-[#CFC2BA] transition hover:border-[rgba(255,248,242,0.45)] hover:text-[#FFF8F2]">
          <Settings size={16} />
        </Link>
        <button type="button" onClick={logout} aria-label="Sign out" className="flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-el border border-[rgba(255,248,242,0.2)] px-3 text-sm font-bold text-[#CFC2BA] transition hover:border-[rgba(255,248,242,0.45)] hover:text-[#FFF8F2]">
          <LogOut size={15} />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </Sidebar>
  )
}
