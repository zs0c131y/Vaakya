"use client"

import { useEffect } from "react"
import Image from "next/image"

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
            background: "#FBF9F6",
            color: "#4A403C",
            fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
            padding: 24,
          }}
        >
          <section
            style={{
              width: "100%",
              maxWidth: 420,
              border: "1px solid rgba(45,36,34,.1)",
              borderRadius: 16,
              background: "#ffffff",
              boxShadow: "0 18px 44px -24px rgba(45,36,34,.2)",
              padding: 28,
              textAlign: "center",
            }}
          >
            <Image
              src="/logo.png"
              alt=""
              aria-hidden
              width={44}
              height={44}
              style={{ width: 44, height: 44, margin: "0 auto 18px", display: "block" }}
            />
            <h1 style={{ margin: 0, color: "#2D2422", fontSize: 24, lineHeight: 1.25 }}>Vaakya could not load</h1>
            <p style={{ margin: "12px 0 20px", color: "#7A6F6C", fontSize: 14, lineHeight: 1.6 }}>
              Refresh the page or try again in a moment.
            </p>
            <button
              type="button"
              onClick={reset}
              style={{
                height: 44,
                border: 0,
                borderRadius: 12,
                background: "#D26941",
                color: "#FFF8F2",
                fontWeight: 700,
                padding: "0 20px",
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
