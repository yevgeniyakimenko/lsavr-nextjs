import type { Config } from "tailwindcss"

import colors from "tailwindcss/colors"

const config: Config = {
  // darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
      colors: {
        shark: {
          // gray
          "50": "#f7f7f8",
          "100": "#eeeef0",
          "200": "#dadadd",
          "300": "#b9bac0",
          "400": "#93949d",
          "500": "#767781",
          "600": "#5f5f6a",
          "700": "#4e4e56",
          "800": "#434349",
          "900": "#3a3a40",
          "950": "#232326",
        },
        sinbad: {
          // bluish green
          "50": "#f3faf8",
          "100": "#d7f0e9",
          "200": "#afe0d5",
          "300": "#94d1c6",
          "400": "#55ac9f",
          "500": "#3b9185",
          "600": "#2e736b",
          "700": "#285d58",
          "800": "#244b48",
          "900": "#21403d",
          "950": "#0e2523",
        },
        jaffa: {
          // orange
          "50": "#fef4ee",
          "100": "#fde5d7",
          "200": "#fac7ae",
          "300": "#f6a07b",
          "400": "#f27249",
          "500": "#ee4a21",
          "600": "#df3117",
          "700": "#b92315",
          "800": "#931e19",
          "900": "#771c17",
          "950": "#400b0a",
        },
        shakespeare: {
          // blue
          "50": "#f3f8fc",
          "100": "#e6f1f8",
          "200": "#c8e2ef",
          "300": "#97cae2",
          "400": "#52a6cc",
          "500": "#3c93bb",
          "600": "#2b779e",
          "700": "#245f80",
          "800": "#21516b",
          "900": "#20455a",
          "950": "#162c3b",
        },
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
export default config
