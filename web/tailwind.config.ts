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
        sans: ["var(--font-sans)", "Trebuchet MS", "sans-serif"],
        display: ["var(--font-display)", "Times New Roman", "serif"],
      },
      colors: {
        brand: {
          DEFAULT: "#0e6b64",
          deep: "#0a4f4a",
          soft: "#d7ebe8",
        },
        signal: {
          DEFAULT: "#b45d22",
          soft: "#f4e4cf",
        },
        ink: {
          strong: "#172030",
          body: "#3e495c",
          muted: "#6d7788",
        },
        canvas: {
          DEFAULT: "#f6f4ee",
          muted: "#ece8dd",
        },
      },
      keyframes: {
        drift: {
          "0%, 100%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(0, -8px, 0)" },
        },
        "pulse-ring": {
          "0%": { boxShadow: "0 0 0 0 rgba(14, 107, 100, 0.28)" },
          "70%": { boxShadow: "0 0 0 12px rgba(14, 107, 100, 0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(14, 107, 100, 0)" },
        },
      },
      animation: {
        drift: "drift 5s ease-in-out infinite",
        "pulse-ring": "pulse-ring 2s infinite",
      },
      boxShadow: {
        soft: "0 24px 80px -40px rgba(17, 28, 46, 0.25)",
        panel: "0 20px 40px -30px rgba(17, 28, 46, 0.35)",
      },
      backgroundImage: {
        mesh: "radial-gradient(at 20% 20%, rgba(215,235,232,.7) 0px, transparent 50%), radial-gradient(at 80% 0%, rgba(244,228,207,.72) 0px, transparent 50%), radial-gradient(at 20% 90%, rgba(224,234,245,.62) 0px, transparent 60%)",
      },
    },
  },
  plugins: [],
}

export default config
