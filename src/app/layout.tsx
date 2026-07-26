import type { Metadata } from 'next';
import './globals.css';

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
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
