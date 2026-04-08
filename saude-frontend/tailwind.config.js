/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}"
  ],
  theme: {
    extend: {
      fontFamily: {
        'display': ['"Syne"', 'sans-serif'],
        'body': ['"DM Sans"', 'sans-serif'],
        'mono': ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        // Neutral base — cool slate
        canvas: {
          50:  '#f4f6f9',
          100: '#e8ecf2',
          200: '#cdd5e0',
          300: '#aab6c8',
          400: '#8093ab',
          500: '#607590',
          600: '#4c5d74',
          700: '#3d4b5e',
          800: '#2e3848',
          900: '#1e2635',
          950: '#111827',
        },
        // Primary accent — deep teal/cyan
        primary: {
          50:  '#edfcfc',
          100: '#d1f7f6',
          200: '#a9eded',
          300: '#6cdedf',
          400: '#2ec7cb',
          500: '#13aab0',
          600: '#0f8a95',
          700: '#136e78',
          800: '#165962',
          900: '#164a52',
          950: '#072e36',
        },
        // Status colors
        status: {
          green:   '#10b981',
          yellow:  '#f59e0b',
          orange:  '#f97316',
          red:     '#ef4444',
          pink:    '#ec4899',
        }
      },
      boxShadow: {
        'glass': '0 4px 24px -4px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.06)',
        'card': '0 1px 3px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.06)',
        'card-hover': '0 4px 8px rgba(0,0,0,0.1), 0 12px 28px rgba(0,0,0,0.1)',
        'badge': '0 2px 8px rgba(0,0,0,0.15)',
      },
      backgroundImage: {
        'mesh-primary': `radial-gradient(at 30% 20%, rgba(19,170,176,0.08) 0, transparent 50%),
                         radial-gradient(at 80% 70%, rgba(19,170,176,0.05) 0, transparent 40%)`,
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.3s ease forwards',
        'slide-up': 'slideUp 0.35s ease forwards',
        'blink': 'blink 1.4s step-end infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
}
