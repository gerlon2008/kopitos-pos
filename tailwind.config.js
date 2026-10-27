/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        kopitos: {
          50: '#fdf4f5',
          100: '#fbe8eb',
          200: '#f7d5d9',
          300: '#f1b4bb',
          400: '#e88693',
          500: '#dc5d6e',
          600: '#c73e51',
          700: '#a72f40',
          800: '#8b2a38',
          900: '#752834',
        },
      },
    },
  },
  plugins: [],
}
