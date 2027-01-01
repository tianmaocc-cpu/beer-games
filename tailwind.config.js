/** @type {import('tailwindcss').Config} */
export default {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        tavern: {
          ink: "#1a0f0a",
          wood: "#2a1810",
          foam: "#f4e8d0",
          gold: "#e8a317",
          amber: "#c45c26",
          moss: "#3d6b4f",
        },
      },
      minHeight: {
        dvh: "100dvh",
      },
    },
  },
  plugins: [],
};
