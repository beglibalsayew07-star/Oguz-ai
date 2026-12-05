/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef8ff',
          100: '#d9f1ff',
          200: '#bfe8ff',
          300: '#8bd2ff',
          400: '#4eb6ff',
          500: '#1b98f0',
          600: '#0f7ad8',
          700: '#115ea6',
          800: '#144d86',
          900: '#183f6b',
        },
        slate: {
          950: '#050b16',
        },
      },
      boxShadow: {
        glow: '0 0 40px rgba(59, 130, 246, 0.18)',
      },
      backgroundImage: {
        grid: 'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.12) 1px, transparent 0)',
      },
    },
  },
  plugins: [],
};
