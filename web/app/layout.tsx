import type { Metadata } from "next"
import { Instrument_Serif, Inter } from "next/font/google"
import "./globals.css"

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  style: ["normal", "italic"],
  weight: "400",
})

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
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
    <html lang="en" className={`${instrumentSerif.variable} ${inter.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  )
}
