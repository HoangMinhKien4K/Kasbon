import type { Metadata } from 'next';
import { EB_Garamond, Josefin_Sans } from 'next/font/google';
import './globals.css';

const josefinSans = Josefin_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '600', '700'],
  variable: '--font-josefin',
});

const ebGaramond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-garamond',
});

export const metadata: Metadata = {
  title: 'Kasbon — Draw your earned wages',
  description: 'Draw your earned wages. No payday loans.',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={`${josefinSans.variable} ${ebGaramond.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
