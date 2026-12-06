/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class", // toggle dark theme by adding `dark` class on <html>
  theme: {
    extend: {
      colors: {
        // Sahulat brand (green + blue from the task paper logo).
        brand: { green: "#16a34a", blue: "#2563eb", dark: "#0f172a" },
      },
      fontFamily: {
        // Inter for body/UI, Space Grotesk for headings/brand.
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'ui-sans-serif', 'sans-serif'],
      },
      // Custom keyframes used for UI animations across the app.
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        scaleIn: {
          "0%": { opacity: "0", transform: "scale(0.96)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        pingSoft: {
          "0%": { transform: "scale(1)", opacity: "0.6" },
          "100%": { transform: "scale(2.2)", opacity: "0" },
        },
      },
      animation: {
        fadeIn: "fadeIn 0.5s ease-out both",
        slideUp: "slideUp 0.5s ease-out both",
        scaleIn: "scaleIn 0.35s ease-out both",
        shimmer: "shimmer 1.5s infinite",
        float: "float 3s ease-in-out infinite",
        pingSoft: "pingSoft 1.2s ease-out infinite",
      },
    },
  },
  plugins: [],
};
