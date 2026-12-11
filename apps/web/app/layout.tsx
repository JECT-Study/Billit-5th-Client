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

// 개발 서버에 SITE_URL이 아직 없어서 개발 주소를 기본값으로 둠. 운영 배포 전에는 SITE_URL을 꼭 설정해야 함
const siteUrl = process.env.SITE_URL || 'https://dev.jectbillit.duckdns.org';
const description = '여행 정산을 쉽고 간편하게';

export const metadata: Metadata = {
  // 카카오톡 등이 OG 이미지를 가져가려면 절대 URL이 필요함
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
