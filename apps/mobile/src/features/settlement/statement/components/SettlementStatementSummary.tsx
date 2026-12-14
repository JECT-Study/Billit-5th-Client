import { View } from 'react-native';

import { SettlementStatusBadge } from '@/features/settlement/components/SettlementStatusBadge';
import type { SettlementStatement } from '@/features/settlement/settlementSchema';
import {
  formatStatementDate,
  SETTLEMENT_METHOD_DESCRIPTIONS,
} from '@/features/settlement/statement/settlementStatement';
import { Text } from '@/shared/ui/Text';

type SettlementStatementSummaryProps = {
  statement: Pick<
    SettlementStatement,
    'tripName' | 'createdAt' | 'status' | 'settlementMethod'
  >;
};

export function SettlementStatementSummary({
  statement,
}: SettlementStatementSummaryProps) {
  return (
    <View className="flex-row items-end justify-between gap-12">
      <View className="shrink gap-4">
        <Text
          accessibilityRole="header"
          lineBreakStrategyIOS="hangul-word"
          className="text-title-3 text-strong font-bold"
        >
          {statement.tripName}
        </Text>
        <Text className="text-caption-2 text-secondary font-normal">
          {formatStatementDate(statement.createdAt)}
        </Text>
      </View>
      <View className="items-end gap-4">
        <View className="rounded-100 h-30 justify-center bg-white px-10">
          <SettlementStatusBadge status={statement.status} />
        </View>
        <Text className="text-caption-2 text-strong font-normal">
          {SETTLEMENT_METHOD_DESCRIPTIONS[statement.settlementMethod]}
        </Text>
      </View>
    </View>
  );
}
