/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Financial Terminal Theme
        terminal: {
          bg: '#03070B',           // Deep black background
          panel: '#0A1018',        // Dark charcoal panels
          panelHover: '#101822',   // Slightly lighter panel
          border: '#1A2633',       // Subtle borders
          borderHover: '#253444',  // Hover borders
        },
        emerald: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',          // Primary emerald
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
        },
        // Semantic colors for financial data
        positive: '#10B981',       // Green for gains
        negative: '#EF4444',       // Red for losses
        neutral: '#6B7280',        // Gray for neutral
        warning: '#F59E0B',        // Amber for warnings
        info: '#3B82F6',           // Blue for info
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      fontSize: {
        'xs': ['0.7rem', { lineHeight: '1.4' }],
        'sm': ['0.8rem', { lineHeight: '1.5' }],
        'base': ['0.9rem', { lineHeight: '1.6' }],
        'lg': ['1rem', { lineHeight: '1.6' }],
        'xl': ['1.125rem', { lineHeight: '1.5' }],
        '2xl': ['1.25rem', { lineHeight: '1.4' }],
        '3xl': ['1.5rem', { lineHeight: '1.3' }],
        '4xl': ['2rem', { lineHeight: '1.2' }],
      },
      spacing: {
        '1': '0.25rem',
        '2': '0.5rem',
        '3': '0.75rem',
        '4': '1rem',
        '5': '1.25rem',
        '6': '1.5rem',
        '8': '2rem',
        '10': '2.5rem',
        '12': '3rem',
        '16': '4rem',
      },
      borderRadius: {
        'none': '0',
        'sm': '2px',
        'DEFAULT': '4px',
        'md': '6px',
        'lg': '8px',
        'xl': '12px',
        'full': '9999px',
      },
      boxShadow: {
        'panel': '0 2px 8px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(26, 38, 51, 0.5)',
        'panel-hover': '0 4px 16px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(37, 52, 68, 0.7)',
        'glow-emerald': '0 0 20px rgba(16, 185, 129, 0.15)',
        'glow-emerald-strong': '0 0 30px rgba(16, 185, 129, 0.3)',
      },
      transitionDuration: {
        'fast': '150ms',
        'normal': '250ms',
        'slow': '350ms',
      },
      transitionTimingFunction: {
        'ease-out': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}