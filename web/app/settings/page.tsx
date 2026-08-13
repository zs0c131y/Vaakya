import type { Metadata } from "next"
import DashboardSidebar from "@/components/DashboardSidebar"
import AccountSettingsForm from "@/components/AccountSettingsForm"
import { requireCurrentUser } from "@/lib/auth"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Account settings",
  robots: { index: false, follow: false },
}

export default async function SettingsPage() {
  const { user } = await requireCurrentUser()

  return (
    <div className="flex min-h-[100dvh] flex-col bg-oat text-ink-body lg:flex-row">
      <DashboardSidebar active="settings" userName={user.name} avatarColor={user.avatarColor} />
      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-7 xl:px-8">
        <div className="mx-auto w-full max-w-[min(100%,1180px)]">
          <div className="mb-6"><p className="eyebrow">Account</p><h1 className="mt-3 font-display text-[2rem] leading-tight sm:text-[2.45rem]">Profile &amp; settings</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-taupe">Manage your personal details and keep your account secure.</p></div>
          <AccountSettingsForm name={user.name} email={user.email} phone={user.phone} role={user.role} avatarColor={user.avatarColor} lastLoginAt={user.lastLoginAt?.toISOString()} passwordChangedAt={user.passwordChangedAt?.toISOString()} />
        </div>
      </main>
    </div>
  )
}
