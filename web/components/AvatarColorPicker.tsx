"use client"

import { Check } from "lucide-react"
import { AVATAR_COLORS, type AvatarColorId } from "@/lib/avatar-colors"

export default function AvatarColorPicker({
  value,
  onChange,
  disabled,
}: {
  value?: string
  onChange: (id: AvatarColorId) => void
  disabled?: boolean
}) {
  return (
    <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Avatar color">
      {AVATAR_COLORS.map((color) => {
        const selected = (value || AVATAR_COLORS[0].id) === color.id
        return (
          <button
            key={color.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={color.label}
            disabled={disabled}
            onClick={() => onChange(color.id)}
            className="grid h-9 w-9 place-items-center rounded-full border-2 transition disabled:cursor-not-allowed disabled:opacity-60"
            style={{ backgroundColor: color.bg, borderColor: selected ? color.fg : "transparent" }}
          >
            {selected && <Check size={15} style={{ color: color.fg }} />}
          </button>
        )
      })}
    </div>
  )
}
