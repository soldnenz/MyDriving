/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Основная палитра с лучшим контрастом
        primary: {
          50: '#F8FAFC',    // Очень светло-серый
          100: '#F1F5F9',   // Светло-серый
          200: '#E2E8F0',   // Серый
          300: '#CBD5E1',   // Средне-серый
          400: '#94A3B8',   // Темно-серый
          500: '#64748B',   // Очень темно-серый
          600: '#475569',   // Почти черный
          700: '#334155',   // Черный
          800: '#1E293B',   // Очень черный
          900: '#0F172A',   // Максимально черный
          950: '#020617'    // Почти черный
        },
        // Акцентные цвета
        accent: {
          blue: '#3B82F6',      // Синий
          indigo: '#6366F1',    // Индиго
          purple: '#8B5CF6',   // Фиолетовый
          pink: '#EC4899',      // Розовый
          orange: '#F59E0B',   // Оранжевый
          green: '#10B981',    // Зеленый
          red: '#EF4444'        // Красный
        },
        // Семантические цвета
        success: '#10B981',
        warning: '#F59E0B',
        error: '#EF4444',
        info: '#3B82F6'
      },
      fontFamily: {
        'sans': ['Inter', 'system-ui', 'sans-serif'],
        'display': ['Poppins', 'system-ui', 'sans-serif']
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'bounce-gentle': 'bounceGentle 2s infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite'
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' }
        },
        bounceGentle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' }
        }
      }
    },
  },
  plugins: [],
}
