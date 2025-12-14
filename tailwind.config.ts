import type { Config } from 'tailwindcss'

export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{ts,tsx,js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: '#0F3D91',
          foreground: '#ffffff',
        },
        muted: '#f5f7fb',
        border: '#e5e7eb',
      },
      borderRadius: {
        lg: '12px',
      },
    },
  },
  plugins: [],
} satisfies Config;
