import type { Metadata, Viewport } from 'next';
import { Comfortaa, Nunito } from 'next/font/google';
import './globals.css';
import TabBar from '@/components/TabBar';
import RegisterSW from '@/components/RegisterSW';
import AuthGate from '@/components/AuthGate';
import { withBase } from '@/lib/base-path';

const comfortaa = Comfortaa({ subsets: ['latin', 'cyrillic'], variable: '--font-comfortaa' });
const nunito = Nunito({ subsets: ['latin', 'cyrillic'], variable: '--font-nunito' });

export const metadata: Metadata = {
  title: 'Лёгка',
  description: 'Контроль веса, питания и активности',
  manifest: withBase('/manifest.webmanifest'),
  appleWebApp: { capable: true, title: 'Лёгка', statusBarStyle: 'default' },
  icons: {
    icon: [{ url: withBase('/icons/favicon-32.png'), sizes: '32x32', type: 'image/png' }],
    apple: [{ url: withBase('/icons/apple-touch-icon.png'), sizes: '180x180' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#2B8CBE',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${comfortaa.variable} ${nunito.variable}`}>
      <body className="font-sans">
        <AuthGate>
          <main className="mx-auto max-w-md px-4 pb-28 pt-4">{children}</main>
          <TabBar />
        </AuthGate>
        <RegisterSW />
      </body>
    </html>
  );
}
