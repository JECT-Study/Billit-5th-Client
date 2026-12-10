import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
} from 'react-native';

import { COLORS } from '@/theme/theme.generated';

const PULSE_DURATION = 800;
const PULSE_MAX_OPACITY = 0.6;

type SkeletonProps = {
  // 크기와 모서리를 정한다. 예: "h-[16px] w-[120px] rounded-6"
  className?: string;
};

/**
 * 로딩 중 자리를 잡아 두는 회색 박스. 처음 불러올 때처럼 보여줄 데이터가 아직 없을 때 쓴다.
 * 이미 데이터가 있는 새로고침에는 쓰지 않고 RefreshControl 스피너를 쓴다.
 * 동작 줄이기를 켠 기기에서는 움직이지 않는다.
 */
export function Skeleton({ className }: SkeletonProps) {
  const [pulse] = useState(() => new Animated.Value(0));
  const [isReducedMotionEnabled, setReducedMotionEnabled] = useState(true);

  useEffect(() => {
    let isMounted = true;
    let hasChanged = false;
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        hasChanged = true;
        setReducedMotionEnabled(enabled);
      },
    );
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (isMounted && !hasChanged) setReducedMotionEnabled(enabled);
    });
    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    pulse.setValue(0);
    if (isReducedMotionEnabled) return;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: PULSE_MAX_OPACITY,
          duration: PULSE_DURATION,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: PULSE_DURATION,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [isReducedMotionEnabled, pulse]);

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={`bg-gray-2 overflow-hidden ${className ?? ''}`}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: COLORS['gray-3'], opacity: pulse },
        ]}
      />
    </View>
  );
}
