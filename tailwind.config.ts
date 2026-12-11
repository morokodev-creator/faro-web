import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        faro: {
          navy: "#0F294A",
          "navy-dark": "#0B192C",
          "navy-light": "#1A3B66",
          cobalt: "#2563EB",
          "cobalt-light": "#EFF6FF",
          amber: "#F59E0B",
          "amber-dark": "#D97706",
          cream: "#FEF3C7",
          bg: "#F8FAFC",
          ink: "#0B192C",
          slate: "#334155",
          emerald: "#059669",
          "emerald-light": "#ECFDF5",
          red: "#DC2626",
          "red-light": "#FEF2F2",
        },
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        "faro-card": "0 2px 12px -2px rgba(15, 41, 74, 0.06), 0 1px 3px -1px rgba(15, 41, 74, 0.04)",
        "faro-elevated": "0 10px 30px -8px rgba(15, 41, 74, 0.14)",
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
    },
  },
  plugins: [],
};

export default config;
