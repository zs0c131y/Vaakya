"use client"

import { useRouter } from "next/navigation"
import { LogOut } from "lucide-react"

export default function LogoutButton({ className = "" }: { className?: string }) {
  const router = useRouter()

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/login")
    router.refresh()
  }

  return (
    <button type="button" onClick={logout} className={className || "btn-secondary"}>
      Sign out
      <LogOut size={15} />
    </button>
  )
}

