import { useEffect, useRef, useState } from 'react';

type Options = {
  // 로딩이 이 시간(ms) 안에 끝나면 스켈레톤을 띄우지 않는다.
  delay?: number;
  // 한번 띄운 스켈레톤은 이 시간(ms) 동안 유지한다.
  minDuration?: number;
};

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
    if (isLoading) {
      if (isVisible) return;
      const timer = setTimeout(() => {
        shownAtRef.current = Date.now();
        setIsVisible(true);
      }, delay);
      return () => clearTimeout(timer);
    }
    if (!isVisible) return;
    const remaining = minDuration - (Date.now() - shownAtRef.current);
    const timer = setTimeout(() => setIsVisible(false), Math.max(0, remaining));
    return () => clearTimeout(timer);
  }, [isLoading, isVisible, delay, minDuration]);

  return isVisible;
}
