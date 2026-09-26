"use client"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { ChevronDown, ClipboardList, MessageCircle } from "lucide-react"

const options = [
  { label: "Chat", description: "Talk it through, one message at a time.", href: "/explore", icon: MessageCircle },
  { label: "Questionnaire", description: "Answer a set of questions step by step.", href: "/prototype", icon: ClipboardList },
]

type ScreeningMenuProps = {
  /** Classes applied to the trigger button. */
  className?: string
  /** Trigger label; defaults to "Begin screening". */
  label?: string
  /** Where the panel sits relative to the trigger. */
  align?: "left" | "right"
  /** Render the panel in normal flow (for containers that clip overflow). */
  inline?: boolean
  /** Called after an option is chosen. */
  onSelect?: () => void
}

export default function ScreeningMenu({
  className = "btn-primary",
  label = "Begin screening",
  align = "left",
  inline = false,
  onSelect,
}: ScreeningMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.stopPropagation()
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className={inline ? "relative w-full" : "relative"}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className={className}
      >
        {label}
        <ChevronDown size={15} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          id={panelId}
          className={`${
            inline
              ? "mt-2"
              : `absolute top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] ${align === "right" ? "right-0" : "left-0"}`
          } grid gap-1 rounded-2xl border border-line bg-white p-2 text-left shadow-lift`}
        >
          {options.map(({ label: optionLabel, description, href, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={() => {
                  setOpen(false)
                  onSelect?.()
                }}
                className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition hover:bg-oat"
              >
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-peach-light text-terra-deep">
                  <Icon size={16} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-extrabold text-espresso">{optionLabel}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-taupe-dark">{description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
