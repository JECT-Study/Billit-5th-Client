import type { Metadata } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';

import { Providers } from '@/components/Providers';

import './globals.css';

const billitSans = localFont({
  src: [
    { path: '../../../packages/fonts/BillitSans-Regular.woff2', weight: '400' },
    { path: '../../../packages/fonts/BillitSans-Medium.woff2', weight: '500' },
    {
      path: '../../../packages/fonts/BillitSans-SemiBold.woff2',
      weight: '600',
    },
    { path: '../../../packages/fonts/BillitSans-Bold.woff2', weight: '700' },
  ],
  variable: '--font-billit-sans',
  display: 'swap',
});

// 배포 환경은 SITE_URL로 주소를 받음. 값이 없을 때만 개발 주소를 씀
const siteUrl = process.env.SITE_URL || 'https://dev.billit.kr';
const description = '여행 정산을 쉽고 간편하게';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Billit',
  description,
  openGraph: {
    title: 'Billit',
    description,
    siteName: 'Billit',
    locale: 'ko_KR',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={billitSans.variable}>
      <body className="font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
