import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        p1: '#3b82f6',
        p2: '#ef4444',
        host: '#f59e0b',
      },
    },
  },
  plugins: [],
};
export default config;
