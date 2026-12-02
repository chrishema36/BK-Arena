/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        arena: {
          midnight: '#071426',
          navy: '#102C54',
          electric: '#1457A6',
          mist: '#F5F7FA',
          gold: '#E9B94B',
          bronze: '#7E5A3D',
        },
      },
      fontFamily: {
        sans: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 40px rgba(20, 87, 166, 0.35)',
        gold: '0 0 30px rgba(233, 185, 75, 0.25)',
      },
    },
  },
  plugins: [],
};
