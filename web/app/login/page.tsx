import type { Metadata } from "next"
import { redirect } from "next/navigation"
import LoginPageClient from "@/components/LoginPageClient"
import { getCurrentUser } from "@/lib/auth"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
}

export default async function LoginPage() {
  const auth = await getCurrentUser()
  if (auth) {
    redirect(auth.user.passwordChangeRecommended ? "/change-password" : "/dashboard")
  }

  return <LoginPageClient />
}
