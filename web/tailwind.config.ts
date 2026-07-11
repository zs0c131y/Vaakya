import type { Config } from "tailwindcss"

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        // Calm clinical palette with a warm terracotta brand accent.
        oat: {
          DEFAULT: "#F6F7F8",
          deep: "#EDF0F2",
          dark: "#DDE2E6",
        },
        card: "#FFFFFF",
        terra: {
          DEFAULT: "#B65335",
          deep: "#943F26",
          soft: "#F2C9B5",
        },
        peach: {
          DEFAULT: "#F4D3C2",
          light: "#FFF0E8",
        },
        espresso: {
          DEFAULT: "#17212B",
          raised: "#23313E",
        },
        taupe: {
          DEFAULT: "#5B6975",
          light: "#65727E",
          dark: "#3F4C58",
        },
        crimson: {
          DEFAULT: "#B13E4A",
          wash: "#FAE8EA",
        },
        sage: {
          DEFAULT: "#2F766D",
          wash: "#E6F2EF",
        },
        // Back-compat aliases so any straggler class stays on-palette.
        paper: {
          DEFAULT: "#F6F7F8",
          raised: "#FFFFFF",
          deep: "#EDF0F2",
        },
        ink: {
          strong: "#17212B",
          body: "#3B4854",
          muted: "#5B6975",
          faint: "#65727E",
        },
        pine: {
          DEFAULT: "#B65335",
          deep: "#943F26",
          wash: "#FFF0E8",
        },
        clay: {
          DEFAULT: "#943F26",
          wash: "#F4D3C2",
        },
        night: {
          DEFAULT: "#17212B",
          raised: "#23313E",
        },
        brand: {
          DEFAULT: "#B65335",
          deep: "#943F26",
          soft: "#F4D3C2",
        },
        canvas: {
          DEFAULT: "#F6F7F8",
          muted: "#EDF0F2",
        },
      },
      borderColor: {
        line: "rgba(23, 33, 43, 0.13)",
        "line-faint": "rgba(23, 33, 43, 0.075)",
      },
      borderRadius: {
        card: "20px",
        el: "12px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(23,33,43,.035), 0 18px 46px -28px rgba(23,33,43,.26)",
        lift: "0 28px 70px -32px rgba(23,33,43,.38)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "mic-pulse": {
          "0%": { boxShadow: "0 0 0 0 rgba(200, 98, 66, 0.35)" },
          "70%": { boxShadow: "0 0 0 16px rgba(200, 98, 66, 0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(200, 98, 66, 0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 480ms ease both",
        "mic-pulse": "mic-pulse 2s ease-out infinite",
      },
    },
  },
  plugins: [],
}

export default config
