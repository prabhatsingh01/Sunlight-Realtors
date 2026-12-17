/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0B1E4B',
          dark: '#050D24',
          light: '#162F6A',
        },
        amberbrand: {
          DEFAULT: '#F39C12',
          gold: '#EEA21E',
          dark: '#D9820B',
          cream: '#FDF6EB',
          soft: '#FEF3E2',
        },
      },
      fontFamily: {
        heading: ['Poppins', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        serif: ['Playfair Display', 'serif'],
      },
    },
  },
  plugins: [],
};
