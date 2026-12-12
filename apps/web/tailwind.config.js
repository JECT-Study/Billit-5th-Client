const sharedPreset = require('@billit/config/tailwind-preset');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [sharedPreset],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-billit-sans)', 'sans-serif'],
      },
      colors: {
        billit: {
          black: '#1a1a1a',
          'gray-008': '#292c2d',
          'sky-40': '#73ceff',
          'sky-60': '#4c9bc5',
        },
      },
    },
  },
  plugins: [],
};
