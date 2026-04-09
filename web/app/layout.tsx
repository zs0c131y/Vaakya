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
  title: "VAAKYA - Explainable Voice AI for Early Autism Screening",
  description:
    "VAAKYA is a voice-based AI screening assistant that helps caregivers describe child behavior and receive explainable early-risk insights aligned with DSM-5 and ISAA criteria.",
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
    title: "VAAKYA - Explainable Voice AI for Early Autism Screening",
    description: "Helping caregivers speak. Helping children be heard.",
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
