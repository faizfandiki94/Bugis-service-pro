import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#080705",
        charcoal: "#15120f",
        panel: "#1d1813",
        gold: "#d8ae5e",
        cream: "#f4ead8",
        burgundy: "#53212b",
        emerald: "#4faa72"
      },
      boxShadow: {
        glow: "0 18px 70px rgba(216, 174, 94, 0.14)",
        panel: "0 20px 80px rgba(0, 0, 0, 0.38)"
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["Playfair Display", "Georgia", "serif"]
      }
    }
  },
  plugins: []
};

export default config;
