"use client"

import { useState, type ReactNode } from "react"
import { Eye, EyeOff } from "lucide-react"

export default function PasswordInput({
  value,
  onChange,
  placeholder,
  autoComplete,
  required,
  minLength,
  autoFocus,
  ariaInvalid,
  ariaDescribedBy,
  icon,
  wrapperClassName,
  inputClassName = "min-w-0 flex-1 bg-transparent text-sm outline-none",
  toggleClassName = "shrink-0 text-ink-muted transition hover:text-brand",
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  autoComplete?: string
  required?: boolean
  minLength?: number
  autoFocus?: boolean
  ariaInvalid?: boolean
  ariaDescribedBy?: string
  icon?: ReactNode
  wrapperClassName: string
  inputClassName?: string
  toggleClassName?: string
}) {
  const [visible, setVisible] = useState(false)

  return (
    <span className={wrapperClassName}>
      {icon && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true">{icon}</span>}
      <input
        type={visible ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        autoFocus={autoFocus}
        aria-invalid={ariaInvalid || undefined}
        aria-describedby={ariaDescribedBy}
        className={inputClassName}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className={`inline-grid h-10 w-10 place-items-center rounded-lg ${toggleClassName}`}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </span>
  )
}
