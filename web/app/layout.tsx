import type { Metadata } from "next"
import { IBM_Plex_Sans, IBM_Plex_Serif } from "next/font/google"
import "./globals.css"

const plexSerif = IBM_Plex_Serif({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  style: ["normal", "italic"],
  weight: ["400", "500", "600", "700"],
})

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  weight: ["400", "500", "600", "700"],
})

export const metadata: Metadata = {
  title: "VAAKYA - Voice-first ASD Screening Research Assistant",
  description:
    "VAAKYA helps caregivers turn developmental concerns into structured, explainable screening observations for research and clinician handoff.",
  keywords: [
    "autism screening",
    "ASD",
    "voice AI",
    "explainable AI",
    "India",
    "ISAA",
    "DSM-5",
    "early intervention",
  ],
  openGraph: {
    title: "VAAKYA - Voice-first ASD Screening Research Assistant",
    description: "Structured caregiver observations for screening support, research capture, and clinician handoff.",
    type: "website",
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${plexSerif.variable} ${plexSans.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  )
}
