import LottieView, { type AnimationObject } from 'lottie-react-native';
import { useEffect, useRef } from 'react';
import { useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

const DESIGN_SCREEN_WIDTH = 375;
const DESIGN_WIDTH = 296;
const DESIGN_HEIGHT = 434;

const PLAY_COUNT = 2;
const REST_MS = 1000;

type OnboardingAnimationProps = {
  source: AnimationObject;
  onComplete: () => void;
};

export function OnboardingAnimation({
  source,
  onComplete,
}: OnboardingAnimationProps) {
  const { width } = useWindowDimensions();
  const isReducedMotion = useReducedMotion();
  const lottieRef = useRef<LottieView>(null);
  const finishedCountRef = useRef(0);
  const restTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(restTimerRef.current), []);

  function handleAnimationFinish(isCancelled: boolean) {
    if (isCancelled || isReducedMotion) return;

    finishedCountRef.current += 1;
    const hasPlayedAll = finishedCountRef.current >= PLAY_COUNT;

    clearTimeout(restTimerRef.current);
    restTimerRef.current = setTimeout(() => {
      if (hasPlayedAll) {
        onComplete();
      } else {
        lottieRef.current?.play(source.ip, source.op);
      }
    }, REST_MS);
  }

  return (
    <LottieView
      ref={lottieRef}
      source={source}
      autoPlay={!isReducedMotion}
      loop={false}
      progress={isReducedMotion ? 1 : undefined}
      resizeMode="contain"
      onAnimationFinish={handleAnimationFinish}
      style={{
        width: (width * DESIGN_WIDTH) / DESIGN_SCREEN_WIDTH,
        aspectRatio: DESIGN_WIDTH / DESIGN_HEIGHT,
        maxHeight: '100%',
      }}
    />
  );
}
