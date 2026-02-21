import type { Metadata } from 'next';
import { ThemeProvider } from 'next-themes';
import { QueryProvider } from '@/components/providers/QueryProvider';
import { Toaster } from 'react-hot-toast';
import './globals.css';

export const metadata: Metadata = {
  title: 'GeoOffer — Discover Local Deals Near You',
  description: 'AI-powered geo-intelligent platform for discovering personalized offline store offers within 20km of you.',
  keywords: ['local offers', 'nearby deals', 'geo-location', 'coupons', 'offline shopping'],
  openGraph: {
    title: 'GeoOffer',
    description: 'Discover personalized local deals powered by AI',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('geo-theme');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  var theme = stored || (prefersDark ? 'dark' : 'light');
                  document.documentElement.setAttribute('data-theme', theme);
                  document.documentElement.className = theme;
                } catch(e) {}
              })();
            `,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ThemeProvider
          attribute="data-theme"
          defaultTheme="system"
          enableSystem
          storageKey="geo-theme"
          themes={['light', 'dark']}
        >
          <QueryProvider>
            {children}
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-light)',
                  backdropFilter: 'blur(16px)',
                  boxShadow: 'var(--shadow-md)',
                  fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif',
                  fontSize: '14px',
                  fontWeight: '500',
                  borderRadius: '12px',
                  padding: '12px 16px',
                },
                success: {
                  iconTheme: { primary: '#0D9488', secondary: 'white' },
                },
                error: {
                  iconTheme: { primary: '#F43F5E', secondary: 'white' },
                },
              }}
            />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
