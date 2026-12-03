import { Pressable, View } from 'react-native';

import {
  formatRateAmount,
  formatRegisteredDate,
} from '@/features/exchangeRate/exchangeRateDisplay';
import type { PersonalRate } from '@/features/exchangeRate/exchangeRateSchema';
import { CURRENCY_SYMBOLS } from '@/shared/currency';
import { Checkbox } from '@/shared/ui/Checkbox';
import { CurrencyFlag } from '@/shared/ui/CurrencyFlag';
import { Text } from '@/shared/ui/Text';

type ExchangeRateRowProps = {
  record: PersonalRate;
  isSelected: boolean;
  onPress: (record: PersonalRate) => void;
};

export function ExchangeRateRow({
  record,
  isSelected,
  onPress,
}: ExchangeRateRowProps) {
  const foreignLabel = `${CURRENCY_SYMBOLS[record.currency]}1`;
  const krwLabel = `${CURRENCY_SYMBOLS.KRW}${formatRateAmount(record.rate)}`;

  function handlePress() {
    onPress(record);
  }

  return (
    <View className="gap-6">
      <Text className="text-caption-2 font-normal text-black">
        {formatRegisteredDate(record.createdAt)}
      </Text>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`${foreignLabel} = ${krwLabel}`}
        accessibilityState={{ checked: isSelected }}
        onPress={handlePress}
        className="flex-row items-center gap-14"
      >
        <Checkbox isChecked={isSelected} />
        <View className="h-48 flex-1 flex-row items-center gap-12">
          <View className="flex-1 flex-row items-center gap-[1px]">
            <CurrencyFlag currency={record.currency} />
            <View className="border-sky-40 px-18 h-48 flex-1 justify-center border-b">
              <Text
                numberOfLines={1}
                className="text-body-2 text-strong font-medium"
              >
                {foreignLabel}
              </Text>
            </View>
          </View>
          <Text className="text-body-2 font-medium text-black">=</Text>
          <View className="flex-1 flex-row items-center gap-[1px]">
            <CurrencyFlag currency="KRW" />
            <View className="border-sky-40 px-18 h-48 flex-1 justify-center border-b">
              <Text
                numberOfLines={1}
                className="text-body-2 text-strong font-medium"
              >
                {krwLabel}
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
    </View>
  );
}
