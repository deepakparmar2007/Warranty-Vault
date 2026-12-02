export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          navy: '#0F172A',
          indigo: '#4F46E5',
        },
        surface: {
          light: '#F8FAFC',
          dark: '#0B1120',
        },
        warranty: {
          active: '#10B981',
          expiring: '#F59E0B',
          expired: '#EF4444',
        },
      },
    },
  },
  plugins: [],
};
