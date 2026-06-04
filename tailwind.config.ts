import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0a1f44',
          dark: '#061530',
          mid: '#122b5e',
          light: '#1e3d7a',
        },
        accent: {
          DEFAULT: '#1a73e8',
          light: '#4d9ef5',
        },
        gold: {
          DEFAULT: '#f0b429',
          light: '#ffd166',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'sans-serif'],
      },
      borderRadius: {
        sm: '7px',
        DEFAULT: '12px',
        lg: '16px',
        xl: '20px',
      },
      boxShadow: {
        sm: '0 1px 4px rgba(10,31,68,0.08)',
        DEFAULT: '0 4px 16px rgba(10,31,68,0.12)',
        lg: '0 8px 32px rgba(10,31,68,0.18)',
      },
      keyframes: {
        'slide-in': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
      animation: {
        'slide-in': 'slide-in 0.3s ease',
        'fade-in': 'fade-in 0.2s ease',
      },
    },
  },
  plugins: [],
}

export default config
