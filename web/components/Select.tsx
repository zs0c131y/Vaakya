"use client"

import { useEffect, useRef, useState } from "react"
import { Check, ChevronDown } from "lucide-react"

export type SelectOption = { value: string; label: string }

export default function Select({
  value,
  onChange,
  options,
  className = "",
  size = "md",
  disabled = false,
}: {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  className?: string
  size?: "sm" | "md"
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const current = options.find((option) => option.value === value)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  const heightClass = size === "sm" ? "h-10 text-sm" : "h-11 text-sm"

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex w-full items-center justify-between gap-2 rounded-el border-[1.5px] border-line bg-card px-3.5 ${heightClass} text-left text-ink-body outline-none transition focus-visible:border-terra disabled:opacity-50`}
      >
        <span className="truncate">{current?.label ?? "Select"}</span>
        <ChevronDown size={15} className={`shrink-0 text-taupe-light transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute z-20 mt-1.5 max-h-60 w-full overflow-y-auto rounded-el border border-line-faint bg-card py-1 shadow-lift"
        >
          {options.map((option) => (
            <li key={option.value} role="option" aria-selected={option.value === value}>
              <button
                type="button"
                onClick={() => {
                  onChange(option.value)
                  setOpen(false)
                }}
                className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm transition hover:bg-peach-light ${
                  option.value === value ? "font-bold text-terra-deep" : "text-ink-body"
                }`}
              >
                {option.label}
                {option.value === value && <Check size={14} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
