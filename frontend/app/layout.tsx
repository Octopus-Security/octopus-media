import type { Metadata } from 'next';
// octopus-kit first: tokens (with Media's accent, from data-app="media" on <html>), then base, components and
// layout, then this app's own CSS. tailwind.config.ts maps the class names onto the same tokens.
import 'octopus-kit/tokens/tokens.css';
import 'octopus-kit/tokens/accents.css';
import 'octopus-kit/ui/base.css';
import 'octopus-kit/ui/components.css';
import 'octopus-kit/ui/layout.css';
import './globals.css';
// The theme boot applies the suite's saved light/dark choice and accent before first paint.
const themeBoot = process.env.OCTOPUS_THEME_BOOT || ''; // inlined at build by next.config.mjs

export const metadata: Metadata = {
  title: 'Octopus Media',
  description: 'Track your anime, movies, TV shows, and music.',
  // Brand pack favicon, served by octopus-auth (the pull model: auth hosts
  // the assets, this app holds only its slug). See
  // octopus-vault/FAVICON-PACK-SPEC.md §5. The manifest fetch must be
  // anonymous (uncredentialed) — auth serves /brand/* publicly with
  // Access-Control-Allow-Origin: *, which browsers refuse for a credentialed
  // request. Next's typed Metadata API has no crossorigin field for the
  // manifest <link>, but omitting it is correct here rather than a gap: a
  // manifest fetch's default credentials mode is already "omit"/anonymous,
  // the same thing the EJS/static apps spell out explicitly as
  // crossorigin="anonymous".
  icons: {
    icon: 'https://auth.octopustechnology.net/brand/media/favicon.svg',
    apple: 'https://auth.octopustechnology.net/brand/media/apple-touch-icon.png',
  },
  manifest: 'https://auth.octopustechnology.net/brand/media/site.webmanifest',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the theme boot sets data-theme on <html> before React hydrates.
    <html lang="en" data-app="media" suppressHydrationWarning>
      <head>
        {themeBoot && <script dangerouslySetInnerHTML={{ __html: themeBoot }} />}
      </head>
      <body className="bg-bg text-text-body min-h-screen">
        {/* The suite nav bar (octopus-kit .o-nav). */}
        <nav className="o-nav" aria-label="Main">
          <a href="/" className="o-nav__brand">Octopus Media</a>
          <span className="o-nav__spacer" />
          <a href="/api/auth/logout" className="o-nav__link">Sign out</a>
        </nav>
        <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
