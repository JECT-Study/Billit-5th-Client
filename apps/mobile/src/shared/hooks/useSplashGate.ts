import { useCallback, useEffect, useReducer } from 'react';

// 재생 완료 신호가 오지 않아도 스플래시에 갇히지 않게 한다. 애니메이션 길이는 2.4초다.
const ANIMATION_TIMEOUT_MS = 5000;

type SplashGate = {
  isAnimationDone: boolean;
  isAppReady: boolean;
};

type SplashGateEvent = 'animationDone' | 'appReady';

export const INITIAL_SPLASH_GATE: SplashGate = {
  isAnimationDone: false,
  isAppReady: false,
};

export function reduceSplashGate(
  gate: SplashGate,
  event: SplashGateEvent,
): SplashGate {
  return event === 'animationDone'
    ? { ...gate, isAnimationDone: true }
    : { ...gate, isAppReady: true };
}

export function isSplashGateOpen({ isAnimationDone, isAppReady }: SplashGate) {
  return isAnimationDone && isAppReady;
}

export function useSplashGate(isAppReady: boolean) {
  const [gate, dispatch] = useReducer(reduceSplashGate, INITIAL_SPLASH_GATE);

  const finishAnimation = useCallback(() => dispatch('animationDone'), []);

  useEffect(() => {
    const timer = setTimeout(finishAnimation, ANIMATION_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [finishAnimation]);

  useEffect(() => {
    if (isAppReady) dispatch('appReady');
  }, [isAppReady]);

  return { isOpen: isSplashGateOpen(gate), finishAnimation };
}
