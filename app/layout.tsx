import ButangLobiGlobal from '@/components/ButangLobiGlobal';
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'e-Olahraga Pro • MSSD Pitas',
  description:
    'Sistem pengurusan kejohanan olahraga bersepadu piawaian KOM, MSSM & MSSN Sabah (Pejabat Pendidikan Daerah Pitas).',
  icons: {
    icon: '/logo-mssd-pitas.png?v=2',
    shortcut: '/logo-mssd-pitas.png?v=2',
    apple: '/logo-mssd-pitas.png?v=2',
  },
  openGraph: {
    title: 'e-Olahraga Pro • MSSD Pitas',
    description:
      'Ekosistem digital pengurusan kejohanan olahraga hujung-ke-hujung dari Daerah Pitas, Sabah.',
    images: ['/logo-mssd-pitas.png'],
  },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="ms"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <ButangLobiGlobal />
      </body>
    </html>
  );
}