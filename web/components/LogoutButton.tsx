"use client"

import { useRouter } from "next/navigation"
import { LogOut } from "lucide-react"


/** Logout action, for callers that need to render their own control. */
export function useLogout() {
  const router = useRouter()

  return async () => {
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/login")
    router.refresh()
  }
}

export default function LogoutButton({ className = "" }: { className?: string }) {
  const logout = useLogout()

  return (
    <button type="button" onClick={logout} className={className || "btn-secondary"}>
      Sign out
      <LogOut size={15} />
    </button>
  )
}

