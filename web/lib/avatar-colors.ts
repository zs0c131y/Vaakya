export type AvatarColorId = "terra" | "sage" | "sky" | "crimson" | "amber" | "plum"

export const AVATAR_COLORS: { id: AvatarColorId; label: string; bg: string; fg: string }[] = [
  { id: "terra", label: "Terra", bg: "#f4d3c2", fg: "#943f26" },
  { id: "sage", label: "Sage", bg: "#e6f2ef", fg: "#2f766d" },
  { id: "sky", label: "Sky", bg: "#eaf1f7", fg: "#2f6690" },
  { id: "crimson", label: "Crimson", bg: "#fae8ea", fg: "#b13e4a" },
  { id: "amber", label: "Amber", bg: "#fbe9c9", fg: "#8a5a12" },
  { id: "plum", label: "Plum", bg: "#efe3f5", fg: "#6a3f91" },
]

export const DEFAULT_AVATAR_COLOR: AvatarColorId = "terra"

export function isAvatarColorId(value: unknown): value is AvatarColorId {
  return typeof value === "string" && AVATAR_COLORS.some((color) => color.id === value)
}

export function avatarColorStyle(id?: string) {
  const color = AVATAR_COLORS.find((entry) => entry.id === id) || AVATAR_COLORS[0]
  return { backgroundColor: color.bg, color: color.fg }
}
