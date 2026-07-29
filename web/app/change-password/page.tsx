import type { Metadata } from "next"
import { redirect } from "next/navigation"
import ChangePasswordForm from "@/components/ChangePasswordForm"
import { requireCurrentUser } from "@/lib/auth"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Set your password",
  robots: { index: false, follow: false },
}

export default async function ChangePasswordPage() {
  const { user } = await requireCurrentUser({ allowPasswordChange: true })
  if (!user.passwordChangeRecommended) redirect("/dashboard")

  return <ChangePasswordForm name={user.name} email={user.email} />
}
