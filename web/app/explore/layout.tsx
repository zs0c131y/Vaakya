import type { Metadata } from "next"

const description =
  "Start a caregiver-friendly screening chat that organizes developmental concerns into structured observations for clinician review."

export const metadata: Metadata = {
  title: "Screening Chat",
  description,
  alternates: {
    canonical: "/explore",
  },
  openGraph: {
    title: "Vaakya Screening Chat",
    description,
    url: "/explore",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, type: "image/jpeg", alt: "Vaakya screening chat" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vaakya Screening Chat",
    description,
    images: ["/og-image.jpg"],
  },
}

export default function ExploreLayout({ children }: { children: React.ReactNode }) {
  return children
}
