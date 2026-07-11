"use client"

import Link from "next/link"
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import { ChevronsLeft } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import type { CSSProperties, ReactNode } from "react"

/**
 * Collapsible sidebar primitives.
 *
 * The whole design rests on one rule: nothing inside the sidebar re-lays-out
 * while it collapses. The inner column keeps its expanded width forever and is
 * clipped by the shell, so text never re-wraps and icons never move. Only two
 * things animate — the shell's `width` and the opacity of anything that can't
 * survive in a 76px rail.
 *
 * Rail geometry (must stay in sync with the .sb-* rules in globals.css):
 *   rail 76 = 12 (inner pad) + 52 (icon cell) + 12 (inner pad)
 * so an icon centred in the 52px cell sits at x=38 — dead centre of the rail —
 * in both states. That invariance is what makes the motion read as smooth.
 */

const RAIL_WIDTH = 76
const DEFAULT_EXPANDED = 264
const DEFAULT_DRAWER = 304

type SidebarContextValue = {
  collapsed: boolean
  toggle: () => void
}

const SidebarContext = createContext<SidebarContextValue>({ collapsed: false, toggle: () => {} })

export function useSidebarCollapse(storageKey: string) {
  const [collapsed, setCollapsed] = useState(false)
  const [ready, setReady] = useState(false)
  const frames = useRef<number[]>([])

  useEffect(() => {
    try {
      if (window.localStorage.getItem(storageKey) === "1") setCollapsed(true)
    } catch {
      // storage unavailable (private mode, blocked cookies) — default to expanded
    }

    // Restoring a collapsed sidebar must not animate on first paint. Two frames:
    // the first lets React commit the restored width, the second re-enables
    // transitions once that width has actually painted.
    frames.current.push(
      requestAnimationFrame(() => {
        frames.current.push(requestAnimationFrame(() => setReady(true)))
      }),
    )

    const pending = frames.current
    return () => pending.forEach(cancelAnimationFrame)
  }, [storageKey])

  const toggle = useCallback(() => {
    setCollapsed((previous) => {
      const next = !previous
      try {
        window.localStorage.setItem(storageKey, next ? "1" : "0")
      } catch {
        // non-fatal: collapse still works, it just won't survive a reload
      }
      return next
    })
  }, [storageKey])

  return { collapsed, setCollapsed, toggle, ready }
}

export function Sidebar({
  collapsed,
  ready,
  toggle,
  mobile = "bar",
  barWrap = false,
  drawerOpen = false,
  expandedWidth = DEFAULT_EXPANDED,
  drawerWidth = DEFAULT_DRAWER,
  className = "",
  children,
}: {
  collapsed: boolean
  ready: boolean
  toggle: () => void
  /** How the sidebar behaves below `lg`: a sticky top bar, or an off-canvas drawer. */
  mobile?: "bar" | "drawer"
  /** Let the mobile top bar wrap onto a second row (for a full-width scrolling nav). */
  barWrap?: boolean
  drawerOpen?: boolean
  expandedWidth?: number
  drawerWidth?: number
  className?: string
  children: ReactNode
}) {
  const style = {
    "--sb-w": `${expandedWidth}px`,
    "--sb-rail": `${RAIL_WIDTH}px`,
    "--sb-drawer": mobile === "drawer" ? `${drawerWidth}px` : "100%",
  } as CSSProperties

  const mobileClass =
    mobile === "drawer"
      ? `fixed inset-y-0 left-0 z-40 flex flex-col shadow-[0_0_80px_-20px_rgba(45,36,34,0.75)] lg:static lg:z-auto lg:translate-x-0 lg:shadow-none ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`
      : `sticky top-0 z-20 flex items-center justify-between gap-3 px-4 py-3 lg:flex-col lg:flex-nowrap lg:items-stretch lg:justify-start lg:p-0 ${
          barWrap ? "flex-wrap" : "flex-nowrap"
        }`

  return (
    <SidebarContext.Provider value={{ collapsed, toggle }}>
      <aside
        data-collapsed={collapsed}
        data-ready={ready}
        data-mobile={mobile}
        style={style}
        className={`sb-shell shrink-0 bg-espresso text-peach-light lg:h-[100dvh] ${mobileClass} ${className}`}
      >
        <div className="sb-inner">{children}</div>
      </aside>
    </SidebarContext.Provider>
  )
}

/** Brand lockup. The mark lives in the icon cell, so it never moves. */
export function SidebarHeader({
  href = "/",
  mark,
  title,
  subtitle,
  action,
}: {
  href?: string
  mark: ReactNode
  title: string
  subtitle?: string
  /** Optional trailing control, e.g. a drawer close button. */
  action?: ReactNode
}) {
  // In `bar` mode the header is a flex row child of the mobile top bar, so it
  // must size to content there and only grow at `lg`. A trailing `action`
  // (drawer close) needs the link to grow at every width to push it right.
  return (
    <div className="flex h-12 min-w-0 items-center lg:mb-1">
      <Link
        href={href}
        aria-label={title}
        className={`flex min-w-0 items-center ${action ? "flex-1" : "lg:flex-1"}`}
      >
        <span className="sb-cell">{mark}</span>
        <span className="sb-fade min-w-0 flex-1 leading-tight">
          <span className="block truncate font-display text-lg leading-none text-[#FFF8F2] lg:text-xl">{title}</span>
          {subtitle && (
            <span className="mt-1 hidden truncate text-[10px] font-bold uppercase tracking-[0.14em] text-[#A99B92] lg:block">
              {subtitle}
            </span>
          )}
        </span>
      </Link>
      {action}
    </div>
  )
}

/**
 * Desktop-only collapse control. It occupies a permanent rail row rather than
 * hopping between the header and the footer, so it never unmounts and focus is
 * never lost across a toggle.
 */
export function SidebarToggle({ label = "Collapse" }: { label?: string }) {
  const { collapsed, toggle } = useContext(SidebarContext)
  const action = collapsed ? "Expand sidebar" : "Collapse sidebar"

  return (
    <button
      type="button"
      onClick={toggle}
      title={action}
      aria-label={action}
      aria-expanded={!collapsed}
      className="group relative hidden h-11 w-full items-center rounded-el text-sm font-bold text-[#A99B92] transition-colors hover:text-[#FFF8F2] focus-visible:outline-none lg:flex"
    >
      <span className="sb-pill group-hover:bg-[rgba(255,248,242,0.07)] group-focus-visible:ring-2 group-focus-visible:ring-peach/60" />
      <span className="sb-cell">
        <ChevronsLeft size={17} className={`sb-chevron ${collapsed ? "rotate-180" : ""}`} />
      </span>
      <span aria-hidden className="sb-fade truncate">
        {label}
      </span>
    </button>
  )
}

export function SidebarNav({ children, label, className = "" }: { children: ReactNode; label: string; className?: string }) {
  return (
    <nav className={`hidden min-h-0 flex-1 space-y-1 lg:block ${className}`} aria-label={label}>
      {children}
    </nav>
  )
}

/** Full-bleed hairline. Clipped to the rail when collapsed, which reads correctly. */
export function SidebarDivider() {
  return <div className="my-3 hidden h-px shrink-0 bg-[rgba(255,248,242,0.1)] lg:block" aria-hidden />
}

/** Anything that cannot survive in a 76px rail: wrap it and it fades out. */
export function SidebarFade({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`sb-fade ${className}`}>{children}</div>
}

export function SidebarFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 lg:mt-auto lg:flex-col lg:items-stretch lg:gap-2 lg:border-t lg:border-[rgba(255,248,242,0.12)] lg:pt-4">
      {children}
    </div>
  )
}

type SidebarItemProps = {
  icon: LucideIcon
  label: string
  active?: boolean
  badge?: number
  /** `accent` paints the pill in terracotta — for the one primary action per sidebar. */
  tone?: "default" | "accent" | "danger"
  /**
   * Draw the pill as an outlined button rather than a bare nav row. Use for the
   * footer *actions* (refresh, sign out) so they don't read as navigation. The
   * border rides the pill, so it shrinks to a bordered square in the rail.
   */
  outlined?: boolean
  href?: string
  onClick?: () => void
  disabled?: boolean
  /** Replaces the icon, e.g. a spinner. */
  iconNode?: ReactNode
}

export function SidebarItem({
  icon: Icon,
  label,
  active = false,
  badge,
  tone = "default",
  outlined = false,
  href,
  onClick,
  disabled,
  iconNode,
}: SidebarItemProps) {
  const { collapsed } = useContext(SidebarContext)

  const outlineTone =
    tone === "danger"
      ? "border border-[rgba(255,248,242,0.2)] group-hover:border-crimson group-hover:bg-crimson/20"
      : "border border-[rgba(255,248,242,0.2)] group-hover:border-[rgba(255,248,242,0.45)] group-hover:bg-[rgba(255,248,242,0.06)]"

  const pillTone =
    tone === "accent"
      ? "bg-terra shadow-[0_10px_24px_-14px_rgba(181,80,45,0.9)] group-hover:bg-terra-deep"
      : active
        ? "bg-[rgba(250,220,191,0.14)] shadow-[inset_3px_0_0_#FADCBF]"
        : outlined
          ? outlineTone
          : tone === "danger"
            ? "group-hover:bg-crimson/25"
            : "group-hover:bg-[rgba(255,248,242,0.07)]"

  const textTone =
    tone === "accent"
      ? "text-[#FFF8F2]"
      : active
        ? "text-peach"
      : tone === "danger"
        ? "text-[#CFC2BA] hover:text-[#FFB4A6]"
        : "text-[#CFC2BA] hover:text-[#FFF8F2]"

  const rowClass = `group relative flex h-11 w-full shrink-0 items-center rounded-el text-sm font-bold transition-colors focus-visible:outline-none disabled:opacity-50 ${textTone}`

  // The visible label is `visibility: hidden` in the rail, so it cannot be the
  // accessible name. Name the row explicitly instead.
  const accessibleName = badge ? `${label}, ${badge} pending` : label

  const body = (
    <>
      <span className={`sb-pill group-focus-visible:ring-2 group-focus-visible:ring-peach/60 ${pillTone}`} />
      <span className="sb-cell">{iconNode ?? <Icon size={17} />}</span>
      {badge ? (
        <span
          className="sb-rail-only absolute left-[32px] top-[9px] h-2 w-2 rounded-full bg-crimson ring-2 ring-espresso"
          aria-hidden
        />
      ) : null}
      <span aria-hidden className="sb-fade min-w-0 flex-1 truncate pr-2 text-left">
        {label}
      </span>
      {badge ? (
        <span aria-hidden className="sb-fade mr-3 rounded-full bg-crimson px-2 py-0.5 text-[10px] font-extrabold text-[#FFF8F2]">
          {badge}
        </span>
      ) : null}
    </>
  )

  if (href) {
    return (
      <Link href={href} aria-label={accessibleName} title={collapsed ? label : undefined} className={rowClass}>
        {body}
      </Link>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={accessibleName}
      aria-current={active ? "page" : undefined}
      title={collapsed ? label : undefined}
      className={rowClass}
    >
      {body}
    </button>
  )
}
