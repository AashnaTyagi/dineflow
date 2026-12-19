/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        canvas: '#F8F7F4',
        ink: '#111816',
        brand: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
          950: '#022C22',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(17, 24, 22, 0.04), 0 4px 18px rgba(17, 24, 22, 0.03)',
        soft: '0 16px 40px -18px rgba(6, 78, 59, 0.16)',
        float: '0 12px 32px -8px rgba(17, 24, 22, 0.12), 0 2px 6px rgba(17, 24, 22, 0.04)',
      },
    },
  },
  plugins: [],
};
