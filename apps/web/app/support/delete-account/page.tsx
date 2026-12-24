import type { Metadata } from 'next';

import { getSupportHtml } from '@/lib/support';

import '../../terms/terms.css';

// 본문 파일이 없는 컨테이너에서도 열리도록 빌드할 때 만든다.
export const dynamic = 'force-static';

export const metadata: Metadata = { title: '회원탈퇴 안내 | Billit' };

export default function DeleteAccountRoute() {
  return (
    <main className="mx-auto w-full max-w-3xl bg-white px-5 pb-16 pt-8">
      <article
        className="terms-body"
        dangerouslySetInnerHTML={{ __html: getSupportHtml('delete-account') }}
      />
    </main>
  );
}
