import { View } from 'react-native';

import {
  formatStatementAmount,
  type StatementSection,
} from '@/features/settlement/statement/settlementStatement';
import { Text } from '@/shared/ui/Text';

type SettlementStatementShareCardProps = {
  section: Pick<
    StatementSection,
    'currency' | 'totalAmount' | 'expenseCount' | 'shareAmount'
  >;
};

export function SettlementStatementShareCard({
  section,
}: SettlementStatementShareCardProps) {
  return (
    <View className="rounded-12 py-18 gap-14 bg-white px-12">
      <View className="gap-8">
        <View className="flex-row items-center justify-between">
          <View className="rounded-6 bg-gray-1 h-24 justify-center px-10">
            <Text className="text-caption-2 text-secondary font-semibold">
              정산 총액
            </Text>
          </View>
          <Text className="text-caption-2 text-secondary font-semibold">
            {`지출 ${section.expenseCount}건`}
          </Text>
        </View>
        <Text className="text-headline-1 text-strong font-semibold">
          {`총 ${formatStatementAmount(section.currency, section.totalAmount)}`}
        </Text>
      </View>
      <View className="border-gray-3 border-t pt-14">
        <View className="rounded-8 bg-sky-10 gap-4 px-8 py-10">
          <Text className="text-caption-1 text-sky-80 font-medium">
            그 중 나의 총 부담액
          </Text>
          <Text className="text-headline-1 text-sky-80 font-semibold">
            {`총 ${formatStatementAmount(section.currency, section.shareAmount)}`}
          </Text>
        </View>
      </View>
    </View>
  );
}
