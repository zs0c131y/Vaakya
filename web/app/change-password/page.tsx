import { redirect } from "next/navigation"
import ChangePasswordForm from "@/components/ChangePasswordForm"
import { requireCurrentUser } from "@/lib/auth"

export const dynamic = "force-dynamic"

export default async function ChangePasswordPage() {
  const { user } = await requireCurrentUser({ allowPasswordChange: true })
  if (!user.passwordChangeRecommended) redirect("/dashboard")

  return <ChangePasswordForm name={user.name} email={user.email} />
}
