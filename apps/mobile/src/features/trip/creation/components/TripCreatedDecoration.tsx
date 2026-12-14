import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TripCreatedRays } from '@/features/trip/creation/components/TripCreatedRays';
import { CompletionGlow } from '@/shared/ui/CompletionGlow';

// Figma 2260:19811 기준 위치. 세로는 상태바 아래부터, 가로는 화면 가운데부터 잰다.
const RAYS_TOP = 92;
const RAYS_OFFSET_FROM_CENTER = -79.8;

/** 여행방 생성 완료 화면 뒤에 깔리는 원형 빛과 별빛 장식. 화면 전체를 채우는 부모의 첫 자식으로 둔다. */
export function TripCreatedDecoration() {
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <CompletionGlow />
      <View
        style={[
          styles.layer,
          {
            top: insets.top + RAYS_TOP,
            marginLeft: RAYS_OFFSET_FROM_CENTER,
          },
        ]}
      >
        <TripCreatedRays />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: '50%' },
});
