import * as SplashScreen from 'expo-splash-screen';
import LottieView from 'lottie-react-native';
import { useEffect } from 'react';
import { Platform, StyleSheet } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  useReducedMotion,
} from 'react-native-reanimated';
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { useSplashGate } from '@/shared/hooks/useSplashGate';
import { getLoginLogoTop, LOGIN_LOGO_WIDTH } from '@/shared/loginLogoLayout';
import { GradientBackground } from '@/shared/ui/GradientBackground';
import { COLORS } from '@/theme/theme.generated';

const LOGO_REVEAL = require('@/assets/lottie/logo-reveal.json');

const ANIMATION_WIDTH = 375;
const ANIMATION_HEIGHT = 812;
// 애니메이션 마지막 프레임에서 로고의 왼쪽 위 좌표
const ANIMATION_LOGO_X = 145;
const ANIMATION_LOGO_Y = 186;

// 애플 로그인 버튼은 iOS에만 있다.
const LOGIN_BUTTON_COUNT = Platform.OS === 'ios' ? 3 : 2;

const REDUCED_MOTION_HOLD_MS = 1000;
const BACKGROUND_FADE_IN_MS = 300;
const FADE_OUT_MS = 250;

void SplashScreen.preventAutoHideAsync();
// Android 기본값(400ms)으로 흐려지면 애니메이션 앞부분이 가려진다.
SplashScreen.setOptions({ duration: 0 });

type SplashOverlayProps = {
  isAppReady: boolean;
  onFinish: () => void;
};

export function SplashOverlay({ isAppReady, onFinish }: SplashOverlayProps) {
  const isReducedMotion = useReducedMotion();
  const { width, height } = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  const { isOpen, finishAnimation } = useSplashGate(isAppReady);

  useEffect(() => {
    if (!isReducedMotion) return;

    const timer = setTimeout(finishAnimation, REDUCED_MOTION_HOLD_MS);
    return () => clearTimeout(timer);
  }, [isReducedMotion, finishAnimation]);

  useEffect(() => {
    if (isOpen) onFinish();
  }, [isOpen, onFinish]);

  function handleAnimationFinish(isCancelled: boolean) {
    // iOS는 자동 재생이 두 번 호출되어, 시작하자마자 첫 재생이 취소로 끝난다.
    if (!isCancelled) finishAnimation();
  }

  function handleAnimationFailure() {
    finishAnimation();
  }

  if (isOpen) return null;

  const logoTop = getLoginLogoTop({
    screenHeight: height,
    insetTop: insets.top,
    insetBottom: insets.bottom,
    buttonCount: LOGIN_BUTTON_COUNT,
  });

  return (
    <Animated.View
      exiting={FadeOut.duration(FADE_OUT_MS)}
      onLayout={() => SplashScreen.hide()}
      style={styles.overlay}
    >
      {/* 네이티브 스플래시는 단색만 되므로 흰색에서 로그인 배경색으로 서서히 바꾼다. */}
      <Animated.View
        entering={FadeIn.duration(BACKGROUND_FADE_IN_MS)}
        style={StyleSheet.absoluteFill}
      >
        <GradientBackground endColor={COLORS['sky-gradient-end']} />
      </Animated.View>
      <LottieView
        source={LOGO_REVEAL}
        autoPlay={!isReducedMotion}
        loop={false}
        progress={isReducedMotion ? 1 : undefined}
        onAnimationFinish={handleAnimationFinish}
        onAnimationFailure={handleAnimationFailure}
        style={{
          position: 'absolute',
          left: (width - LOGIN_LOGO_WIDTH) / 2 - ANIMATION_LOGO_X,
          top: logoTop - ANIMATION_LOGO_Y,
          width: ANIMATION_WIDTH,
          height: ANIMATION_HEIGHT,
        }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: COLORS.white },
});
