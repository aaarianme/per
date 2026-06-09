import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Situation-room palette — near-black surfaces + restrained warm gold.
        ink: {
          900: "#0a0a0b",
          850: "#0e0e10",
          800: "#121215",
          750: "#16161a",
          700: "#1c1c21",
          600: "#26262d",
          500: "#33333c",
        },
        gold: {
          DEFAULT: "#C9A96E",
          bright: "#D8BC85",
          dim: "#8C764B",
          faint: "#5C4F36",
        },
        steel: {
          100: "#E6E7EA",
          200: "#C3C5CB",
          300: "#9598A1",
          400: "#6C6F79",
          500: "#4A4D56",
        },
        threat: {
          calm: "#6DAA45",
          watch: "#D19900",
          elevated: "#C97A35",
          critical: "#C0392B",
        },
      },
      fontFamily: {
        display: ['"Saira Condensed"', '"Oswald"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', '"IBM Plex Mono"', "ui-monospace", "monospace"],
        body: ['"Inter"', "system-ui", "sans-serif"],
      },
      letterSpacing: {
        widest2: "0.22em",
      },
      boxShadow: {
        panel: "0 1px 0 rgba(255,255,255,0.03) inset, 0 8px 24px rgba(0,0,0,0.4)",
        gold: "0 0 0 1px rgba(201,169,110,0.35), 0 0 18px rgba(201,169,110,0.12)",
      },
      backgroundImage: {
        grid: "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
} satisfies Config;
