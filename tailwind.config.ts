import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#2B8CBE', dark: '#1D88B8' },
        bg: { from: '#F0F4F8', to: '#E6EEF6' },
        veg: '#ECFDF5',
      },
      fontFamily: {
        display: ['var(--font-comfortaa)', 'sans-serif'],
        sans: ['var(--font-nunito)', 'system-ui', 'sans-serif'],
      },
      borderRadius: { '3xl': '24px' },
    },
  },
  plugins: [],
};
export default config;
