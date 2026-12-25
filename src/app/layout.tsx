import { ClerkProvider } from '@clerk/nextjs';
import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { Suspense } from 'react';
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

export const metadata: Metadata = {
  title: 'Disha AI — Build Practical Skills Beyond One 9-to-5',
  description:
    'Describe the freedom and income you want in English or any Indian language. Pick one realistic modern path, follow a practical roadmap, listen to 5 to 15 min audio episodes, and prove real mastery.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const clerkEnabled = isClerkConfigured();

  const inner = (
    <>
      <Suspense fallback={null}>
        <TopNav clerkConfigured={clerkEnabled} />
      </Suspense>
      <main className="min-h-screen">{children}</main>
    </>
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
