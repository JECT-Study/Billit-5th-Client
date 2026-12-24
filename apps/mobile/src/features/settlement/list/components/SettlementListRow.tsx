import { Pressable, View } from 'react-native';

import { SettlementStatusBadge } from '@/features/settlement/components/SettlementStatusBadge';
import type { SettlementSummary } from '@/features/settlement/settlementSchema';
import { formatCurrencyAmounts } from '@/features/settlement/settlementDisplay';
import { Text } from '@/shared/ui/Text';

type SettlementListRowProps = {
  settlement: SettlementSummary;
  onPress: (settlementId: string) => void;
};

export function SettlementListRow({
  settlement,
  onPress,
}: SettlementListRowProps) {
  const totals = formatCurrencyAmounts(settlement.totals);
  const totalPrefix =
    settlement.settlementMethod === 'KRW_UNIFIED' ? '총 ' : '';
  const mySendTotals = settlement.mySendTotals
    ? formatCurrencyAmounts(settlement.mySendTotals)
    : [];

  function handlePress() {
    onPress(settlement.settlementId);
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${totalPrefix}${totals.join(', ')}${mySendTotals.length > 0 ? `, 내가 보낼 돈 ${mySendTotals.join(', ')}` : ''}`}
      onPress={handlePress}
      className="gap-4 py-10"
    >
      <SettlementStatusBadge status={settlement.status} />
      <View className="flex-row justify-between gap-12">
        <View className="shrink">
          {totals.map((amount, index) => (
            <Text key={amount} className="text-body-1 text-strong font-medium">
              {index === 0 ? `${totalPrefix}${amount}` : amount}
            </Text>
          ))}
        </View>
        <View className="items-end">
          {mySendTotals.map((amount) => (
            <Text key={amount} className="text-body-1 text-strong font-medium">
              {amount}
            </Text>
          ))}
        </View>
      </View>
    </Pressable>
  );
}
