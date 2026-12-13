import { View } from 'react-native';

import { formatStatementCurrencyLabel } from '@/features/settlement/statement/settlementStatement';
import type { Currency } from '@/shared/currency';
import { CurrencyFlag } from '@/shared/ui/CurrencyFlag';
import { Text } from '@/shared/ui/Text';

export function StatementCurrencyHeading({ currency }: { currency: Currency }) {
  return (
    <View className="flex-row items-center gap-6 px-4 py-8">
      <View className="h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-white">
        <CurrencyFlag currency={currency} />
      </View>
      <Text className="text-body-1 text-strong font-semibold">
        {`${formatStatementCurrencyLabel(currency)} 정산`}
      </Text>
    </View>
  );
}
