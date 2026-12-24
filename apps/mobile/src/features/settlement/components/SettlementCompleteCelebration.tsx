import LottieView from 'lottie-react-native';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

const SETTLE_COMPLETE = require('@/assets/lottie/settle-complete.json');

const DESIGN_WIDTH = 375;
const DESIGN_HEIGHT = 812;

export function SettlementCompleteCelebration() {
  const { width } = useWindowDimensions();
  const isReducedMotion = useReducedMotion();

  // 컨페티가 항상 화면 아래 양쪽 모서리에서 터지도록 디자인 비율 그대로 아래에 붙인다.
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LottieView
        source={SETTLE_COMPLETE}
        autoPlay={!isReducedMotion}
        loop={false}
        progress={isReducedMotion ? 1 : undefined}
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          width,
          height: (width * DESIGN_HEIGHT) / DESIGN_WIDTH,
        }}
      />
    </View>
  );
}
