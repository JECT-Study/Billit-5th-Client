import { View } from 'react-native';

import { SettlementListRow } from '@/features/settlement/list/components/SettlementListRow';
import type { SettlementDateGroup } from '@/features/settlement/list/settlementList';
import { Text } from '@/shared/ui/Text';

type SettlementDateGroupCardProps = {
  group: SettlementDateGroup;
  onPressSettlement: (settlementId: string) => void;
};

export function SettlementDateGroupCard({
  group,
  onPressSettlement,
}: SettlementDateGroupCardProps) {
  function handlePressSettlement(settlementId: string) {
    onPressSettlement(settlementId);
  }

  return (
    <View className="bg-light-gray rounded-12 px-18 gap-6 pb-2 pt-10">
      <View className="flex-row justify-between">
        <Text className="text-caption-2 text-secondary font-medium">
          {group.title}
        </Text>
        <Text className="text-caption-2 text-secondary font-medium">
          내가 보낼 돈
        </Text>
      </View>
      <View>
        {group.settlements.map((settlement) => (
          <SettlementListRow
            key={settlement.settlementId}
            settlement={settlement}
            onPress={handlePressSettlement}
          />
        ))}
      </View>
    </View>
  );
}
