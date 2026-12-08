/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#0B0F19',
        surface: '#151C2C',
        elevated: '#1C2538',
        border: 'rgba(148,163,184,0.16)',
        text: '#F1F5F9',
        muted: '#94A3B8',
        accent: '#8CE7D0',
        ok: '#34D399',
        warn: '#FBBF24',
        danger: '#F87171',
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', "'Segoe UI'", 'sans-serif'],
      },
    },
  },
  plugins: [],
};
