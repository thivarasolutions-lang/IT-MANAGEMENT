/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: {
          50: "#F1F7F3",
          100: "#DCEBE1",
          200: "#BCD7C8",
          300: "#90BAA5",
          400: "#619A80",
          500: "#417E62",
          600: "#2F664E",
          700: "#275240",
          800: "#0B4F36",
          900: "#073B2A",
          950: "#04291D",
        },
        gold: {
          50: "#FCF8EE",
          100: "#F6EDD5",
          200: "#ECDBAD",
          300: "#E0C485",
          400: "#D2AC64",
          500: "#C09A4E",
          600: "#A67F3A",
          700: "#85632E",
        },
        plum: {
          50: "#FCF1F5",
          100: "#F8DFE8",
          200: "#F2BFD1",
          300: "#E993B1",
          400: "#DC5F8B",
          500: "#C93A6C",
          600: "#B81B57",
          700: "#9A1449",
        },
        ivory: "#F4EFE5",
        paper: "#FAF7F1",
        ink: "#172620",
        muted: "#6A7A72",
        line: "#E8E0D2",
      },
      fontFamily: {
        sans: ["Manrope", "Segoe UI", "system-ui", "-apple-system", "sans-serif"],
        display: ["Fraunces", "Iowan Old Style", "Palatino Linotype", "Book Antiqua", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(23,38,32,.04), 0 18px 40px -28px rgba(23,38,32,.22)",
        lift: "0 28px 60px -30px rgba(7,59,42,.35)",
        glow: "0 0 0 1px rgba(192,154,78,.25), 0 20px 50px -22px rgba(192,154,78,.35)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      transitionTimingFunction: {
        silk: "cubic-bezier(.22,1,.36,1)",
      },
    },
  },
  plugins: [],
};
