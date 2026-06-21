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
