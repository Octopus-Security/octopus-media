import type { Config } from 'tailwindcss';

// Every colour name this app uses resolves to an octopus-kit token, so the whole client follows the suite
// theme (light, dark, the user's accent) and Media's own accent from tokens/accents.css (data-app="media" on
// <html>), without a class changing in the components. Same approach as octopus-math's client.
// `<alpha-value>` keeps opacity modifiers working (bg-accent/20): Tailwind puts the number in, color-mix applies it.
const tok = (name: string) => `var(--o-${name})`;
const withAlpha = (c: string) => `color-mix(in srgb, ${c} calc(<alpha-value> * 100%), transparent)`;
const solid = (name: string) => withAlpha(tok(name));

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg:          solid('bg'),
        surface:     solid('surface'),
        'surface-2': solid('surface-2'),
        'surface-3': solid('surface-3'),
        border:      solid('border'),
        'border-2':  withAlpha(`color-mix(in srgb, ${tok('border')} 70%, ${tok('dim')})`),
        text:        solid('text'),
        'text-body': withAlpha(`color-mix(in srgb, ${tok('text')} 85%, ${tok('muted')})`),
        muted:       solid('muted'),
        accent:      solid('accent'),
        'accent-h':  solid('accent-hover'),
        'accent-ink': solid('accent-ink'),
        success:     solid('success'),
        warn:        solid('warn'),
        danger:      solid('danger'),
        info:        solid('info'),
        // Music's badge: no kit role, so one fixed pair (light, dark).
        pink:        withAlpha('light-dark(#a3266b, #f0a6ca)'),
      },
      fontFamily: {
        sans: ['var(--o-font-sans)'],
      },
      borderRadius: {
        card: 'var(--o-radius-lg)',
      },
    },
  },
  plugins: [],
};

export default config;
