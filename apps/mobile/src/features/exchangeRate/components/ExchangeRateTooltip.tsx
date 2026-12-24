import { View } from 'react-native';

import { Tooltip } from '@/shared/ui/Tooltip';

export function ExchangeRateTooltip() {
  return (
    <View className="mb-10 items-end">
      <Tooltip
        label="현금, 트래블카드 환전 시 환율을 기록할 수 있어요"
        tailAlignment="right"
      />
    </View>
  );
}
