/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Playfair Display', 'Georgia', 'serif'],
        heading: ['Cabinet Grotesk', 'system-ui', 'sans-serif'],
        body: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono: ['Geist Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        amber: { DEFAULT: '#F59E0B', light: '#FDE68A', dark: '#B45309' },
        teal: { DEFAULT: '#0D9488', light: '#CCFBF1', dark: '#0F766E' },
        rose: { DEFAULT: '#F43F5E', light: '#FFE4E6', dark: '#BE123C' },
        violet: { DEFAULT: '#7C3AED', light: '#EDE9FE', dark: '#5B21B6' },
      },
    },
  },
  plugins: [],
};
