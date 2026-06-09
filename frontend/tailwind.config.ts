import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#2B579A', hover: '#3A6CB5' },
        secondary: { DEFAULT: '#6B7280' },
        danger: { DEFAULT: '#EF4444' },
      },
      fontFamily: {
        sans: ['Inter', 'Hiragino Sans', 'Meiryo', 'sans-serif'],
      },
    },
  },
} satisfies Config;
