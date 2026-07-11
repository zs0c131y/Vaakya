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
            background: "#F6F7F8",
            color: "#3B4854",
            fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
            padding: 24,
          }}
        >
          <section
            style={{
              width: "100%",
              maxWidth: 420,
              border: "1px solid rgba(23,33,43,.1)",
              borderRadius: 20,
              background: "#ffffff",
              boxShadow: "0 18px 46px -28px rgba(23,33,43,.3)",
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
            <h1 style={{ margin: 0, color: "#17212B", fontSize: 24, lineHeight: 1.25 }}>Vaakya could not load</h1>
            <p style={{ margin: "12px 0 20px", color: "#5B6975", fontSize: 14, lineHeight: 1.6 }}>
              Refresh the page or try again in a moment.
            </p>
            <button
              type="button"
              onClick={reset}
              style={{
                height: 44,
                border: 0,
                borderRadius: 12,
                background: "#B65335",
                color: "#FFFFFF",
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
