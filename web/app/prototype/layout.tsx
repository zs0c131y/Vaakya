import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Screening questionnaire",
  description:
    "A structured caregiver questionnaire that organizes developmental observations into a clear summary for clinician review.",
  robots: { index: false, follow: false },
}

export default function PrototypeLayout({ children }: { children: React.ReactNode }) {
  return children
}
