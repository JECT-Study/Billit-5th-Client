import LottieView, { type AnimationObject } from 'lottie-react-native';
import { useEffect, useRef } from 'react';
import { useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

const DESIGN_SCREEN_WIDTH = 375;
const DESIGN_WIDTH = 296;
const DESIGN_HEIGHT = 434;

const REPLAY_DELAY_MS = 800;

type OnboardingAnimationProps = {
  source: AnimationObject;
};

export function OnboardingAnimation({ source }: OnboardingAnimationProps) {
  const { width } = useWindowDimensions();
  const isReducedMotion = useReducedMotion();
  const lottieRef = useRef<LottieView>(null);
  const replayTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(replayTimerRef.current), []);

  function handleAnimationFinish(isCancelled: boolean) {
    if (isCancelled || isReducedMotion) return;

    clearTimeout(replayTimerRef.current);
    replayTimerRef.current = setTimeout(() => {
      lottieRef.current?.play(source.ip, source.op);
    }, REPLAY_DELAY_MS);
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
