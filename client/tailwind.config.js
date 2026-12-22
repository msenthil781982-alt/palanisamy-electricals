/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        navy: {
          950: '#040814',
          900: '#070e20',
          850: '#0a132a',
          800: '#0e1936',
          700: '#162447',
          600: '#1e315f',
        },
        volt: {
          cyan: '#06b6d4',
          glow: '#22d3ee',
          amber: '#f59e0b',
          spark: '#fbbf24',
          violet: '#8b5cf6',
        },
      },
      boxShadow: {
        'glow-cyan': '0 0 24px -6px rgba(6, 182, 212, 0.35)',
        'glow-amber': '0 0 24px -6px rgba(245, 158, 11, 0.35)',
        'glow-violet': '0 0 24px -6px rgba(139, 92, 246, 0.3)',
        'card-dark': '0 10px 35px -12px rgba(0, 0, 0, 0.55)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.25s ease-out',
        'slide-up': 'slideUp 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.99)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
    },
  },
  plugins: [],
};

