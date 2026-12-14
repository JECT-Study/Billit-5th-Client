import { View } from 'react-native';

import type { CurrencyAmount } from '@/features/settlement/settlementSchema';
import { formatCurrencyAmounts } from '@/features/settlement/settlementDisplay';
import { Text } from '@/shared/ui/Text';

type SettlementTotalCardProps = {
  totals: CurrencyAmount[];
  expenseCount: number;
};

export function SettlementTotalCard({
  totals,
  expenseCount,
}: SettlementTotalCardProps) {
  return (
    <View className="rounded-12 bg-sky-10 py-18 gap-14 px-12">
      <View className="flex-row items-center justify-between">
        <View className="rounded-6 h-24 justify-center bg-white px-10">
          <Text className="text-caption-2 text-secondary font-semibold">
            정산 총액
          </Text>
        </View>
        <Text className="text-caption-2 text-secondary font-semibold">
          {`지출 ${expenseCount}건`}
        </Text>
      </View>
      <View>
        {formatCurrencyAmounts(totals).map((amount, index) => (
          <Text
            key={amount}
            className="text-heading-1 text-strong font-semibold"
          >
            {index === 0 ? `총 ${amount}` : amount}
          </Text>
        ))}
      </View>
    </View>
  );
}
