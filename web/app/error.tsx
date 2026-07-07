"use client"

import { useEffect } from "react"
import { RefreshCw } from "lucide-react"

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("App error:", error)
  }, [error])

  return (
    <main className="grid min-h-[100dvh] place-items-center bg-oat px-5 text-ink-body">
      <section className="panel w-full max-w-md p-8 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-el bg-peach text-terra-deep">
          <RefreshCw size={19} />
        </span>
        <h1 className="mt-5 font-display text-[1.55rem] leading-tight">Vaakya could not load this page</h1>
        <p className="mt-3 text-sm leading-6 text-taupe">Refresh the page or try again in a moment.</p>
        <button type="button" onClick={reset} className="btn-primary mt-6">
          Try again
        </button>
      </section>
    </main>
  )
}
