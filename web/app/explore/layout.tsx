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
    images: [{ url: "/og-image.png", width: 2848, height: 1504, alt: "Vaakya screening chat" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vaakya Screening Chat",
    description,
    images: ["/og-image.png"],
  },
}

export default function ExploreLayout({ children }: { children: React.ReactNode }) {
  return children
}
