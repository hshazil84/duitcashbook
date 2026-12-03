import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#2E4169',
        accent: '#7F5BBD',
        ink: '#1B2438',
        muted: '#6B6B6B',
        paper: '#F2F2F2',
        line: '#E3E3E3',
        edge: '#D4D4D4',
      },
      fontFamily: {
        sans: ['var(--font-manrope)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
export default config
