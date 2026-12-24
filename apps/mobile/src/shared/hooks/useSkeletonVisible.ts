import { useEffect, useRef, useState } from 'react';

type Options = {
  // 로딩이 이 시간(ms) 안에 끝나면 스켈레톤을 띄우지 않는다.
  delay?: number;
  // 한번 띄운 스켈레톤은 이 시간(ms) 동안 유지한다.
  minDuration?: number;
};

type SkeletonState = {
  isLoading: boolean;
  isVisible: boolean;
  // 스켈레톤을 띄운 시각(ms)
  shownAt: number;
  now: number;
  delay: number;
  minDuration: number;
};

// 다음에 바꿀 표시 상태와 그때까지 기다릴 시간(ms). 바꿀 게 없으면 null.
export function getNextSkeletonChange({
  isLoading,
  isVisible,
  shownAt,
  now,
  delay,
  minDuration,
}: SkeletonState) {
  if (isLoading) return isVisible ? null : { isVisible: true, wait: delay };
  if (!isVisible) return null;
  return {
    isVisible: false,
    wait: Math.max(0, minDuration - (now - shownAt)),
  };
}

/**
 * 스켈레톤을 보여줄지 정한다. 금방 끝나는 로딩에서는 띄우지 않고,
 * 띄운 뒤에는 최소 시간 동안 유지해 잠깐 보였다 사라지며 내용과 겹쳐 보이지 않게 한다.
 */
export function useSkeletonVisible(
  isLoading: boolean,
  { delay = 300, minDuration = 500 }: Options = {},
) {
  const [isVisible, setIsVisible] = useState(false);
  const shownAtRef = useRef(0);

  useEffect(() => {
    const change = getNextSkeletonChange({
      isLoading,
      isVisible,
      shownAt: shownAtRef.current,
      now: Date.now(),
      delay,
      minDuration,
    });
    if (!change) return;
    const timer = setTimeout(() => {
      if (change.isVisible) shownAtRef.current = Date.now();
      setIsVisible(change.isVisible);
    }, change.wait);
    return () => clearTimeout(timer);
  }, [isLoading, isVisible, delay, minDuration]);

  return isVisible;
}
