"use client"

import { useEffect } from "react"

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Global app error:", error)
  }, [error])

  return (
    <html lang="en">
      <body>
        <main
          style={{
            minHeight: "100dvh",
            display: "grid",
            placeItems: "center",
            background: "#f7f4ee",
            color: "#344054",
            fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
            padding: 24,
          }}
        >
          <section
            style={{
              width: "100%",
              maxWidth: 420,
              border: "1px solid rgba(17,24,39,.12)",
              borderRadius: 12,
              background: "#fffdf8",
              padding: 24,
              textAlign: "center",
              boxShadow: "0 24px 80px -44px rgba(15,23,42,.4)",
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                margin: "0 auto 18px",
                borderRadius: 12,
                display: "grid",
                placeItems: "center",
                background: "#08756f",
                color: "white",
                fontWeight: 800,
              }}
            >
              V
            </div>
            <h1 style={{ margin: 0, color: "#111827", fontSize: 24, lineHeight: 1.2 }}>Vaakya could not load</h1>
            <p style={{ margin: "12px 0 20px", color: "#667085", fontSize: 14, lineHeight: 1.6 }}>
              Refresh the page or try again in a moment.
            </p>
            <button
              type="button"
              onClick={reset}
              style={{
                height: 42,
                border: 0,
                borderRadius: 10,
                background: "#08756f",
                color: "white",
                fontWeight: 700,
                padding: "0 18px",
                cursor: "pointer",
              }}
            >
              Try again
            </button>
          </section>
        </main>
      </body>
    </html>
  )
}
