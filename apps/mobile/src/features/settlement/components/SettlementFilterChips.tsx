import { Pressable, View } from 'react-native';

import { SETTLEMENT_FILTER_OPTIONS } from '@/features/settlement/settlementFilter';
import type { SettlementStatus } from '@/features/settlement/settlementSchema';
import { Text } from '@/shared/ui/Text';

type SettlementFilterChipsProps = {
  value: SettlementStatus | undefined;
  onChange: (status: SettlementStatus | undefined) => void;
};

export function SettlementFilterChips({
  value,
  onChange,
}: SettlementFilterChipsProps) {
  return (
    <View className="flex-row gap-6">
      {SETTLEMENT_FILTER_OPTIONS.map((option) => {
        const isSelected = option.status === value;

        function handlePress() {
          onChange(option.status);
        }

        return (
          <Pressable
            key={option.label}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            onPress={handlePress}
            className={`rounded-60 px-14 py-8 ${isSelected ? 'bg-gray-8' : 'bg-gray-1'}`}
          >
            <Text
              className={`text-label-1 font-medium ${isSelected ? 'text-white' : 'text-gray-6'}`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
