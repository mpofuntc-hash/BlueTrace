import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bluetrace: {
          50: '#f0f9fa',
          100: '#d9eef0',
          200: '#b3dde1',
          300: '#80c5cc',
          400: '#4da5af',
          500: '#2d7f82',
          600: '#1f6367',
          700: '#1a5256',
          800: '#173f43',
          900: '#0f2a2d',
          950: '#081a1c',
        },
      },
    },
  },
  plugins: [],
};

export default config;
