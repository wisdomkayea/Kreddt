import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    fontFamily: {
      sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
      serif: ["Geist"],
      mono: ["Geist"],
    },
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
          50: "#F0FDF4",
          100: "#DCFCE7",
          200: "#BBF7D0",
          500: "#22C55E",
          600: "#16A34A",
          700: "#15803D",
          800: "#166534",
        },
        "primary-strong": "var(--primary-strong)",
        "auth-background": "#f4f4f6",
        "auth-ink": "#17202a",
        "auth-muted": "#788294",
        "auth-border": "#d4dbe5",
        "auth-green": "#1fc263",
        "auth-error": "#e72b2b",
        "auth-disabled": "#cfd4dc",
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        border: "var(--border)",
        ring: "var(--ring)",
        ink: "#0F1B14",
        canvas: "#F5F7F1",
        forest: {
          50: "#EAF3EC",
          100: "#CFE6D5",
          300: "#7FB894",
          500: "#2F7A4F",
          600: "#25623F",
          700: "#1B4A2F",
          900: "#0F2E1D"
        },
        gold: {
          200: "#F2E1B0",
          400: "#E0B84E",
          500: "#CC9E2E",
          600: "#A67F20"
        },
        clay: "#B45A3C",
        line: "#DCD7C9",
      },
      fontFamily: {
        display: ["Geist"],
        body: ["Geist"],
        heading: [
          "var(--font-manrope)",
          "var(--font-inter)",
          "ui-sans-serif",
          "sans-serif",
        ],
        mono: ["Geist"],
      },
      borderRadius: {
        sm: "6px",
        md: "10px",
        lg: "16px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(15,27,20,0.06), 0 8px 24px -12px rgba(15,27,20,0.15)",
      },
    },
  },
  plugins: [],
};

export default config;
