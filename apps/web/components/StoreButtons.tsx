import Image from 'next/image';

type StoreButtonsProps = {
  appStoreUrl?: string;
  playStoreUrl?: string;
};

// 두 스토어 가이드라인 모두 배지 높이를 같게 두라고 함.
// 배지 비율만큼 grow를 주면 화면이 좁아져도 두 배지 높이가 같게 줄어들고,
// max-w는 높이 56px 기준 너비라 그보다 커지지 않음
export function StoreButtons({ appStoreUrl, playStoreUrl }: StoreButtonsProps) {
  if (!appStoreUrl && !playStoreUrl) return null;

  return (
    <div className="flex justify-center gap-3.5">
      {/* 값이 있을 때만 해당 버튼을 그린다 (조건부 렌더링) */}
      {appStoreUrl && (
        <a
          href={appStoreUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="App Store에서 받기"
          className="max-w-[182px] grow-[3.243] basis-0"
        >
          <Image
            src="/store-badges/app-store-badge-kr.svg"
            alt=""
            width={129.70071}
            height={40}
            loading="eager"
            className="h-auto w-full"
          />
        </a>
      )}
      {playStoreUrl && (
        <a
          href={playStoreUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Google Play에서 받기"
          className="max-w-[189px] grow-[3.372] basis-0"
        >
          <Image
            src="/store-badges/google-play-badge-kr.svg"
            alt=""
            width={238.96}
            height={70.87}
            loading="eager"
            className="h-auto w-full"
          />
        </a>
      )}
    </div>
  );
}
