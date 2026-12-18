import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { getTermsPage, getTermsPaths } from '@/lib/terms';

import '../terms.css';

type TermsPageProps = {
  params: Promise<{ path: string[] }>;
};

// 본문 파일이 없는 컨테이너에서도 열리도록 빌드할 때 모두 만들고, 나머지 주소는 404로 둔다.
export const dynamic = 'force-static';
// eslint-disable-next-line @typescript-eslint/naming-convention
export const dynamicParams = false;

export function generateStaticParams() {
  return getTermsPaths().map((path) => ({ path }));
}

export async function generateMetadata({
  params,
}: TermsPageProps): Promise<Metadata> {
  const page = getTermsPage((await params).path);
  return { title: page ? `${page.title} | Billit` : 'Billit' };
}

export default async function TermsRoute({ params }: TermsPageProps) {
  const page = getTermsPage((await params).path);
  if (!page) notFound();

  return (
    <main className="mx-auto w-full max-w-3xl bg-white px-5 pb-16 pt-8">
      {page.type === 'document' ? (
        <article
          className="terms-body"
          dangerouslySetInnerHTML={{ __html: page.html }}
        />
      ) : (
        <div className="terms-body">
          <h1>{page.title}</h1>
          <ul>
            {page.links.map(({ href, title }) => (
              <li key={href}>
                <Link href={href}>{title}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
