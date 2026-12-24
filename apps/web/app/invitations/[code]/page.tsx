import type { Metadata } from 'next';

import { CopyCodeButton } from '@/components/CopyCodeButton';
import { StoreButtons } from '@/components/StoreButtons';
import { getStoreUrls } from '@/lib/storeUrls';

type InvitationPageProps = {
  params: Promise<{ code: string }>;
};

const title = 'Billit 여행에 초대받았어요';
const description = '앱에서 초대코드를 입력하고 함께 정산해요';

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    siteName: 'Billit',
    locale: 'ko_KR',
    type: 'website',
    // 페이지에서 openGraph를 정의하면 app/opengraph-image.png가 빠지므로 직접 지정함
    images: [
      {
        url: '/opengraph-image.png',
        width: 800,
        height: 400,
        alt: 'Billit - 여행 정산을 쉽고 간편하게',
      },
    ],
  },
};

export default async function InvitationPage({ params }: InvitationPageProps) {
  // /invitations/ABC123 으로 들어오면 code는 "ABC123"
  const { code } = await params;

  const { appStoreUrl, playStoreUrl } = await getStoreUrls();

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-hidden bg-white px-6 pb-6 pt-[88px]">
      <h1 className="text-billit-gradient mx-auto w-fit text-[24px] font-bold leading-[1.334] tracking-[-0.552px]">
        Billit 여행에 초대받았어요
      </h1>

      <section className="flex flex-1 flex-col items-center justify-center gap-5 pb-12">
        <div className="relative">
          {/* Figma에서 받은 SVG는 브라우저마다 필터가 다르게 그려져서 같은 효과를 CSS로 적용 */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-[-101px] size-[548px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[rgba(199,235,255,0.4)] to-[rgba(199,235,255,0.04)] shadow-[inset_0_0_50px_5px_#fff,0_4px_30px_0_rgba(0,0,0,0.03)]"
          />
          <p className="text-billit-gray-008 relative text-center text-[40px] font-bold leading-[1.3] tracking-[-1.128px]">
            {code}
          </p>
        </div>
        <p className="text-billit-black relative text-center text-[15px] font-semibold leading-[1.467] tracking-[0.144px]">
          Billit 앱을 설치한 뒤,
          <br />
          앱에서 위 초대코드를 입력하세요
        </p>
      </section>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[126px] bg-gradient-to-b from-white/0 to-white to-[65%]"
      />

      <div className="relative flex flex-col gap-[17px]">
        {/* 스토어 버튼. URL이 없는 버튼은 숨겨짐 */}
        <StoreButtons appStoreUrl={appStoreUrl} playStoreUrl={playStoreUrl} />
        <CopyCodeButton code={code} />
      </div>
    </main>
  );
}
