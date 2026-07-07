"use client"

import { useEffect } from "react"
import { RefreshCw } from "lucide-react"

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("App error:", error)
  }, [error])

  return (
    <main className="grid min-h-[100dvh] place-items-center bg-[#f7f4ee] px-5 text-ink-body">
      <section className="w-full max-w-md rounded-lg border border-black/10 bg-[#fffdf8] p-6 text-center shadow-panel">
        <div className="mx-auto grid h-11 w-11 place-items-center rounded-lg bg-brand text-white">
          <RefreshCw size={18} />
        </div>
        <h1 className="mt-5 font-sans text-2xl font-black text-ink-strong">Vaakya could not load this page</h1>
        <p className="mt-3 text-sm leading-6 text-ink-muted">Refresh the page or try again in a moment.</p>
        <button type="button" onClick={reset} className="btn-primary mt-5 rounded-lg">
          Try again
        </button>
      </section>
    </main>
  )
}
