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
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      colors: {
        primary: {
          DEFAULT: "#1E3A8A",
          light: "#DBEAFE",
          50: "#EFF6FF",
        },
        secondary: {
          DEFAULT: "#0F766E",
          light: "#CCFBF1",
          50: "#F0FDFA",
        },
        accent: "#E0F2FE",
        body: "#334155",
        muted: "#64748B",
      },
      animation: {
        "ping-slow": "ping 2s cubic-bezier(0, 0, 0.2, 1) infinite",
        "float": "float 6s ease-in-out infinite",
        "float-delayed": "float 6s ease-in-out 3s infinite",
        "pulse-soft": "pulse-soft 3s ease-in-out infinite",
        "shimmer": "shimmer 2.5s ease-in-out infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-12px)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "0.4" },
          "50%": { opacity: "0.8" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      boxShadow: {
        "card": "0 1px 3px rgba(30, 58, 138, 0.06), 0 4px 16px rgba(30, 58, 138, 0.04)",
        "card-hover": "0 4px 12px rgba(30, 58, 138, 0.1), 0 8px 32px rgba(30, 58, 138, 0.06)",
        "glow": "0 0 40px rgba(30, 58, 138, 0.12)",
        "glow-teal": "0 0 40px rgba(15, 118, 110, 0.12)",
      },
    },
  },
  plugins: [],
}

export default config
