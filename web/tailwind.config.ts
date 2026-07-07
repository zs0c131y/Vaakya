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
        // Warm Earth & Terracotta palette
        oat: {
          DEFAULT: "#FBF9F6",
          deep: "#F3EDE5",
          dark: "#E9E0D4",
        },
        card: "#FFFFFF",
        terra: {
          DEFAULT: "#D26941",
          deep: "#B5502D",
          soft: "#F6D8C4",
        },
        peach: {
          DEFAULT: "#FADCBF",
          light: "#FCEDDD",
        },
        espresso: {
          DEFAULT: "#2D2422",
          raised: "#3B302B",
        },
        taupe: {
          DEFAULT: "#7A6F6C",
          light: "#A69B96",
          dark: "#5C534F",
        },
        crimson: {
          DEFAULT: "#A73C3C",
          wash: "#F6E5E2",
        },
        sage: {
          DEFAULT: "#5F7F62",
          wash: "#E9EFE7",
        },
        // Back-compat aliases so any straggler class stays on-palette.
        paper: {
          DEFAULT: "#FBF9F6",
          raised: "#FFFFFF",
          deep: "#F3EDE5",
        },
        ink: {
          strong: "#2D2422",
          body: "#4A403C",
          muted: "#7A6F6C",
          faint: "#A69B96",
        },
        pine: {
          DEFAULT: "#D26941",
          deep: "#B5502D",
          wash: "#FCEDDD",
        },
        clay: {
          DEFAULT: "#B5502D",
          wash: "#FADCBF",
        },
        night: {
          DEFAULT: "#2D2422",
          raised: "#3B302B",
        },
        brand: {
          DEFAULT: "#D26941",
          deep: "#B5502D",
          soft: "#FADCBF",
        },
        canvas: {
          DEFAULT: "#FBF9F6",
          muted: "#F3EDE5",
        },
      },
      borderColor: {
        line: "rgba(45, 36, 34, 0.12)",
        "line-faint": "rgba(45, 36, 34, 0.07)",
      },
      borderRadius: {
        card: "16px",
        el: "12px",
      },
      boxShadow: {
        card: "0 2px 6px rgba(45, 36, 34, 0.04), 0 18px 44px -24px rgba(45, 36, 34, 0.18)",
        lift: "0 24px 60px -28px rgba(45, 36, 34, 0.28)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "mic-pulse": {
          "0%": { boxShadow: "0 0 0 0 rgba(210, 105, 65, 0.35)" },
          "70%": { boxShadow: "0 0 0 16px rgba(210, 105, 65, 0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(210, 105, 65, 0)" },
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
