import { View } from 'react-native';

import type { SettlementStatementRow as SettlementStatementRowData } from '@/features/settlement/settlementStatementRow';
import { Text } from '@/shared/ui/Text';

type SettlementStatementRowProps = {
  row: SettlementStatementRowData;
};

export function SettlementStatementRow({ row }: SettlementStatementRowProps) {
  const hasAmount =
    row.primaryAmount !== undefined || row.krwAmount !== undefined;

  return (
    <View className="border-gray-2 min-h-[58px] flex-row items-center justify-between border-b px-4 py-8">
      <View className="flex-1 gap-2 pr-10">
        {row.tripName !== undefined ? (
          <Text
            numberOfLines={1}
            className="text-gray-7 text-body-1 font-semibold"
          >
            {row.tripName}
          </Text>
        ) : null}
        {row.period !== undefined ? (
          <Text className="text-gray-4 text-caption-1 font-semibold">
            {row.period}
          </Text>
        ) : null}
      </View>
      {hasAmount ? (
        <View className="items-end gap-2">
          {row.primaryAmount !== undefined ? (
            <Text className="text-heading-2 font-semibold text-black">
              {row.primaryAmount}
            </Text>
          ) : null}
          {row.krwAmount !== undefined ? (
            <Text className="text-caption-1 font-semibold text-black">
              {row.krwAmount}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
