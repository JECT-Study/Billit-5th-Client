const sharedPreset = require('@billit/config/tailwind-preset');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [sharedPreset],
  theme: {
    extend: {
      screens: {
        // 랜딩 좌우 배치용. 1280px 이상이거나, 768px 이상이면서 가로가 세로보다 충분히 긴 창(노트북 창, 가로 태블릿)
        wide: {
          raw: '(min-width: 1280px), (min-width: 768px) and (min-aspect-ratio: 6/5)',
        },
      },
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
