"use client"

import { ChevronDown } from "lucide-react"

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
  const heightClass = size === "sm" ? "h-10 text-sm" : "h-11 text-sm"

  return (
    <span className={`relative block ${className}`}>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className={`w-full appearance-none rounded-el border-[1.5px] border-line bg-card px-3.5 pr-10 ${heightClass} cursor-pointer text-ink-body outline-none transition focus:border-sage focus:ring-4 focus:ring-sage/10 disabled:cursor-not-allowed disabled:opacity-50`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={15}
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-taupe"
      />
    </span>
  )
}
