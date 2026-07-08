import Navbar from "@/components/Navbar"
import Hero from "@/components/Hero"
import Problem from "@/components/Problem"
import HowItWorks from "@/components/HowItWorks"
import Differentiators from "@/components/Differentiators"
import Ethics from "@/components/Ethics"
import Impact from "@/components/Impact"
import Partnership from "@/components/Partnership"
import Footer from "@/components/Footer"
import { getCurrentUser } from "@/lib/auth"

export const dynamic = "force-dynamic"

export default async function Home() {
  const auth = await getCurrentUser()
  const dashboardHref = auth?.user.passwordChangeRecommended ? "/change-password" : "/dashboard"
  const isAuthenticated = Boolean(auth)

  return (
    <main className="relative overflow-hidden">
      <Navbar isAuthenticated={isAuthenticated} dashboardHref={dashboardHref} />
      <Hero isAuthenticated={isAuthenticated} dashboardHref={dashboardHref} />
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
