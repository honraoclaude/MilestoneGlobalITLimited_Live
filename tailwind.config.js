/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#08090D',
        charcoal: '#12151C',
        electric: '#438BFF',
        digital: '#45E5FF',
        gold: '#D8A34A',
        soft: '#F5F5F5',
        mute: '#9299A6',
        'mgil-bg': '#0a0a0f',
        'mgil-surface': '#0f0f1a',
        'mgil-surface2': '#151525',
        'mgil-blue': '#00d4ff',
        'mgil-blue-dim': '#0099bb',
        'mgil-purple': '#8b5cf6',
        'mgil-purple-dim': '#6d47d9',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-space)', 'var(--font-inter)', 'sans-serif'],
      },
      keyframes: {
        'dot-bounce': {
          '0%, 80%, 100%': { transform: 'scale(0.6)', opacity: '0.4' },
          '40%': { transform: 'scale(1)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
