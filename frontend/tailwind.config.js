/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        vinho: {
          DEFAULT: '#5c1653',
          dark: '#400c3a',
          darker: '#2d0628',
          light: '#79206d',
          accent: '#962b87'
        },
        dourado: {
          DEFAULT: '#d4a359',
          light: '#f3c77d',
          dark: '#b38237',
          glow: '#ffd899'
        },
        dark: {
          bg: '#090d16',
          card: '#111827',
          cardHover: '#1a2234',
          border: '#1f293d',
          muted: '#94a3b8'
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'serif']
      }
    },
  },
  plugins: [],
}
