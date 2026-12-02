import Image from 'next/image';

type StoreButtonsProps = {
  appStoreUrl?: string;
  playStoreUrl?: string;
};

const badgeClassName =
  'flex h-[52px] items-center bg-[#2b2b2b] font-semibold text-white';
const captionClassName = 'text-[12px] leading-[1.334] tracking-[0.3024px]';
const storeNameClassName =
  '-ml-0.5 -mt-[5px] text-[20px] leading-[1.4] tracking-[-0.24px]';

export function StoreButtons({ appStoreUrl, playStoreUrl }: StoreButtonsProps) {
  if (!appStoreUrl && !playStoreUrl) return null;

  return (
    <div className="grid auto-cols-fr grid-flow-col gap-[7px]">
      {/* 값이 있을 때만 해당 버튼을 그린다 (조건부 렌더링) */}
      {appStoreUrl && (
        <a
          href={appStoreUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="App Store에서 받기"
          className={`${badgeClassName} gap-3 rounded-[8px] pl-3`}
        >
          <Image
            src="/invitation/apple.svg"
            alt=""
            width={26.7508}
            height={32.81}
          />
          <span className="flex flex-col">
            <span className={captionClassName}>Download on the</span>
            <span className={storeNameClassName}>App Store</span>
          </span>
        </a>
      )}
      {playStoreUrl && (
        <a
          href={playStoreUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Google Play에서 받기"
          className={`${badgeClassName} gap-2 rounded-[5px] pl-[11px]`}
        >
          <Image
            src="/invitation/google-play.svg"
            alt=""
            width={27.9965}
            height={31.196}
          />
          <span className="flex flex-col">
            <span className={captionClassName}>Get it on</span>
            <span className={storeNameClassName}>Google Play</span>
          </span>
        </a>
      )}
    </div>
  );
}
