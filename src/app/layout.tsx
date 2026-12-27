import { ClerkProvider } from '@clerk/nextjs';
import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { Suspense } from 'react';
import { AudioPlayerProvider } from '@/components/AudioPlayerContext';
import { TopNav } from '@/components/TopNav';
import { isClerkConfigured } from '@/lib/auth';
import './globals.css';

const displayFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display-face',
});

const sansFont = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans-face',
});

const monoFont = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono-face',
});

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'https://disha-ai-mu.vercel.app');

const siteTitle = 'SelfBuilt — Build Practical Skills Beyond One 9-to-5';
const siteDescription =
  'Turn your freedom and income goal into one committed roadmap. Practical guides, 5 to 15 min audio episodes in 13 Indian language styles, and real milestone proof.';

export const viewport: Viewport = {
  themeColor: '#163B2D',
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: '%s · SelfBuilt',
  },
  description: siteDescription,
  applicationName: 'SelfBuilt',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: '/',
    siteName: 'SelfBuilt',
    title: siteTitle,
    description: siteDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const clerkEnabled = isClerkConfigured();

  const inner = (
    <AudioPlayerProvider>
      <Suspense fallback={null}>
        <TopNav clerkConfigured={clerkEnabled} />
      </Suspense>
      <main className="min-h-screen">{children}</main>
    </AudioPlayerProvider>
  );

  return (
    <html
      lang="en"
      className={`${displayFont.variable} ${sansFont.variable} ${monoFont.variable}`}
    >
      <body className="font-sans bg-[#F7F4ED] text-[#181614] antialiased selection:bg-[#1E4D3B]/18 selection:text-[#181614]">
        {clerkEnabled ? (
          <ClerkProvider
            afterSignOutUrl="/"
            signInFallbackRedirectUrl="/dashboard"
            signUpFallbackRedirectUrl="/dashboard"
            appearance={{
              variables: {
                colorPrimary: '#181614',
                colorBackground: '#FFFFFF',
                colorForeground: '#181614',
                colorInput: '#F8F6F1',
                colorInputForeground: '#181614',
                borderRadius: '0.75rem',
              },
            }}
          >
            {inner}
          </ClerkProvider>
        ) : (
          inner
        )}
      </body>
    </html>
  );
}
