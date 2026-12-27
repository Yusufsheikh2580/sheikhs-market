
import type { Config } from 'tailwindcss';
import typography from '@tailwindcss/typography';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#111111',
          secondary: '#1B1B1B',
          admin: '#181818',
        },
        ink: {
          primary: '#F5F1E9',
          secondary: '#AAA49A',
        },
        accent: {
          DEFAULT: '#C6AD87',
          hover: '#DDC49E',
          soft: '#30291F',
        },
        sale: '#E57373',
        success: '#81B89A',
        card: '#202020',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 4px 20px rgba(0,0,0,0.25)',
        'card-hover': '0 8px 28px rgba(0,0,0,0.4)',
        modal: '0 24px 64px rgba(0,0,0,0.5)',
      },
      borderColor: {
        subtle: 'rgba(198,173,135,0.13)',
        strong: 'rgba(198,173,135,0.25)',
      },
      maxWidth: {
        container: '1440px',
      },
      spacing: {
        'page-desktop': '64px',
        'page-mobile': '24px',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.8s ease-in-out infinite',
        marquee: 'marquee 30s linear infinite',
      },
    },
  },
  plugins: [typography],
};

export default config;
