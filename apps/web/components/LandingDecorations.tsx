import Image from 'next/image';

type Decoration = {
  src: string;
  // 회전, 투명도처럼 화면 크기와 상관없는 스타일
  className?: string;
  // 태블릿: 폰 목업 안에 놓고 목업 크기 기준 %로 위치와 크기를 잡아, 목업이 커지고 작아져도 함께 움직임
  tablet: { className: string; blurClassName: string };
  // 데스크탑: 시안 좌표에 --u(시안 1px)를 곱해 화면 크기에 맞춰 함께 커지고 작아짐. 세로는 화면 가운데 기준
  desktop: { className: string; blurClassName: string };
  // Figma의 점진적 블러: 위는 선명하고 아래로 갈수록 흐려짐. 선명한 이미지와 흐린 이미지를 위아래 그라데이션으로 겹쳐 흉내 냄
  isProgressive?: boolean;
};

// CSS blur는 Figma 레이어 블러 값의 절반이어야 같은 정도로 흐려짐. 태블릿 blur는 목업 너비 기준(cqw)
const decorations: Decoration[] = [
  {
    src: '/landing/cup.webp',
    className: '-rotate-[15deg] opacity-30',
    tablet: {
      className: 'left-[-38.56%] top-[5.96%] w-[28.41%]',
      blurClassName: 'blur-[0.41cqw]',
    },
    desktop: {
      className:
        'left-[calc(670.5*var(--u))] top-[calc(50%-382*var(--u))] w-[calc(119*var(--u))]',
      blurClassName: 'blur-[calc(1.7*var(--u))]',
    },
  },
  {
    src: '/landing/plate.webp',
    tablet: {
      className: 'left-[-65.13%] top-[56.57%] w-[54.98%]',
      blurClassName: 'blur-[1.62cqw]',
    },
    desktop: {
      className:
        'left-[calc(559*var(--u))] top-[calc(50%+111*var(--u))] w-[calc(230*var(--u))]',
      blurClassName: 'blur-[calc(6.8*var(--u))]',
    },
    isProgressive: true,
  },
  {
    src: '/landing/cart.webp',
    className: 'opacity-60',
    tablet: {
      className: 'left-[102.03%] top-[16.53%] w-[33.21%]',
      blurClassName: 'blur-[0.18cqw]',
    },
    desktop: {
      className:
        'left-[calc(1260*var(--u))] top-[calc(50%-254*var(--u))] w-[calc(140*var(--u))]',
      blurClassName: 'blur-[calc(0.8*var(--u))]',
    },
  },
  {
    src: '/landing/taxi.webp',
    tablet: {
      className: 'left-[105.72%] top-[69.86%] w-[59.41%]',
      blurClassName: 'blur-[1.62cqw]',
    },
    desktop: {
      className:
        'left-[calc(1275*var(--u))] top-[calc(50%+231*var(--u))] w-[calc(250*var(--u))]',
      blurClassName: 'blur-[calc(6.8*var(--u))]',
    },
    isProgressive: true,
  },
];

const imageClassName = 'absolute inset-0 size-full';

// 모바일 시안에는 장식 이미지가 없음. 태블릿용은 폰 목업 안에, 데스크탑용은 페이지에 놓음
export function LandingDecorations({
  layout,
}: {
  layout: 'tablet' | 'desktop';
}) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none hidden ${layout === 'tablet' ? 'wide:hidden md:block' : 'wide:block'}`}
    >
      {decorations.map((decoration) => {
        const { src, className = '', isProgressive } = decoration;
        const { className: positionClassName, blurClassName } =
          decoration[layout];
        return (
          <div
            key={src}
            className={`absolute aspect-square ${positionClassName} ${className}`}
          >
            {isProgressive && (
              <Image
                src={src}
                alt=""
                width={500}
                height={500}
                className={`${imageClassName} [mask-image:linear-gradient(to_bottom,black_15%,transparent_75%)]`}
              />
            )}
            <Image
              src={src}
              alt=""
              width={500}
              height={500}
              className={`${imageClassName} ${blurClassName} ${
                isProgressive
                  ? '[mask-image:linear-gradient(to_bottom,transparent_15%,black_75%)]'
                  : ''
              }`}
            />
          </div>
        );
      })}
    </div>
  );
}
