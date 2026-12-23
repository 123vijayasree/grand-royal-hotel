/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        royal: {
          green: '#102820',
          emerald: '#183A2F',
          deep: '#0B1C16',
          gold: '#C5A46D',
          goldLight: '#D8BE8F',
          goldDark: '#A8864D',
          cream: '#FBF9F4',
          ivory: '#F4EFE4',
          sand: '#E8DFCF',
          ink: '#1A2420',
          muted: '#5D6661',
        },
      },
      fontFamily: {
        sans: ['Poppins', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 20px 60px -20px rgba(16, 40, 32, 0.14)',
        card: '0 8px 30px -12px rgba(16, 40, 32, 0.08)',
        gold: '0 10px 30px -10px rgba(197, 164, 109, 0.35)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pulseGold: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(197, 164, 109, 0.45)' },
          '50%': { boxShadow: '0 0 0 12px rgba(197, 164, 109, 0)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-6px)' },
          '40%, 80%': { transform: 'translateX(6px)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.7s ease-out forwards',
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'pulse-gold': 'pulseGold 2.4s infinite',
        shake: 'shake 0.35s ease-in-out',
      },
    },
  },
  plugins: [],
};
