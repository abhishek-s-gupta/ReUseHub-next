import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/app/**/*.{ts,tsx}', './src/components/**/*.{ts,tsx}', './src/lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bone: 'rgb(var(--rgb-bone) / <alpha-value>)',
        paper: 'rgb(var(--rgb-paper) / <alpha-value>)',
        sand: 'rgb(var(--rgb-sand) / <alpha-value>)',
        ink: 'rgb(var(--rgb-ink) / <alpha-value>)',
        mute: 'rgb(var(--rgb-mute) / <alpha-value>)',
        persimmon: 'rgb(var(--rgb-persimmon) / <alpha-value>)',
        pine: 'rgb(var(--rgb-pine) / <alpha-value>)',
        butter: 'rgb(var(--rgb-butter) / <alpha-value>)',
        'sage-tint': 'var(--color-sage-tint)',
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        hero: ['clamp(56px, 11.6vw, 168px)', { lineHeight: '0.9', letterSpacing: '-0.04em' }],
        h2: ['clamp(40px, 6vw, 84px)', { lineHeight: '0.95', letterSpacing: '-0.04em' }],
        h3: ['clamp(20px, 2.2vw, 34px)', { lineHeight: '1.05', letterSpacing: '-0.03em' }],
        label: ['12px', { lineHeight: '1.2', letterSpacing: '0.1em' }],
      },
      borderRadius: {
        input: 'var(--radius-input)',
        card: 'var(--radius-card)',
        panel: 'var(--radius-panel)',
        'panel-lg': 'var(--radius-panel-lg)',
        pill: 'var(--radius-full)',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        hover: 'var(--shadow-hover)',
        card: 'var(--shadow-card)',
      },
      maxWidth: {
        container: '1240px',
      },
      spacing: {
        gutter: '32px',
      },
      transitionTimingFunction: {
        editorial: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
