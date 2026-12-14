import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import CompletionGlowSvg from '@/assets/images/completion-glow.svg';

// SVG는 블러가 퍼질 여백까지 포함한 크기라 디자인의 원 위치보다 조금 바깥에서 시작한다.
const GLOW_TOP = 144;
const GLOW_OFFSET_FROM_CENTER = -303.5;

export function CompletionGlow() {
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.glow, { top: insets.top + GLOW_TOP }]}>
        <CompletionGlowSvg />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
    left: '50%',
    marginLeft: GLOW_OFFSET_FROM_CENTER,
  },
});
