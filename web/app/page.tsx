import Navbar from "@/components/Navbar"
import Hero from "@/components/Hero"
import Problem from "@/components/Problem"
import HowItWorks from "@/components/HowItWorks"
import Differentiators from "@/components/Differentiators"
import Ethics from "@/components/Ethics"
import Impact from "@/components/Impact"
import Partnership from "@/components/Partnership"
import Footer from "@/components/Footer"

export default function Home() {
  return (
    <main className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 dot-grid opacity-40" />
      <div className="pointer-events-none absolute left-[-12rem] top-36 -z-10 h-80 w-80 rounded-full bg-brand/10 blur-[80px]" />
      <div className="pointer-events-none absolute right-[-10rem] top-[54rem] -z-10 h-72 w-72 rounded-full bg-signal/15 blur-[90px]" />
      <Navbar />
      <Hero />
      <Problem />
      <HowItWorks />
      <Differentiators />
      <Ethics />
      <Impact />
      <Partnership />
      <Footer />
    </main>
  )
}
