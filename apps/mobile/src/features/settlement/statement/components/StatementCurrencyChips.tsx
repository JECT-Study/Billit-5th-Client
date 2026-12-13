import { Pressable, ScrollView } from 'react-native';

import { formatStatementCurrencyLabel } from '@/features/settlement/statement/settlementStatement';
import type { Currency } from '@/shared/currency';
import { Text } from '@/shared/ui/Text';

type StatementCurrencyChipsProps = {
  currencies: Currency[];
  value: Currency | null;
  onChange: (currency: Currency | null) => void;
};

export function StatementCurrencyChips({
  currencies,
  value,
  onChange,
}: StatementCurrencyChipsProps) {
  const options: (Currency | null)[] = [null, ...currencies];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-6"
    >
      {options.map((currency) => {
        const isSelected = currency === value;

        function handlePress() {
          onChange(currency);
        }

        return (
          <Pressable
            key={currency ?? 'ALL'}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={handlePress}
            className={`rounded-full px-10 py-6 ${isSelected ? 'bg-gray-8' : 'bg-white'}`}
          >
            <Text
              className={`text-label-1 font-semibold ${isSelected ? 'text-white' : 'text-secondary'}`}
            >
              {currency === null
                ? '전체'
                : formatStatementCurrencyLabel(currency)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
