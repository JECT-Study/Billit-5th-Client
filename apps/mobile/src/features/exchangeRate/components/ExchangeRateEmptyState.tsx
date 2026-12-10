import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from '@/shared/ui/Text';

export function ExchangeRateEmptyState({ heading }: { heading: ReactNode }) {
  return (
    <View className="flex-1 px-20">
      {heading}
      <View className="flex-1 items-center justify-center">
        <Text className="text-body-1 text-center font-semibold text-black">
          {'아직 등록된 환율이 없어요.\n첫 환율을 등록해보세요!'}
        </Text>
      </View>
    </View>
  );
}
