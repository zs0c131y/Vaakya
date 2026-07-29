import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "System administration",
  robots: { index: false, follow: false },
}

export default function SystemAdminLayout({ children }: { children: React.ReactNode }) {
  return children
}
