import { Pressable, View } from 'react-native';

import type { ExpenseSplitType } from '@/features/expense/shared/hooks/useExpenseFormFields';
import { Text } from '@/shared/ui/Text';

const SPLIT_TYPE_OPTIONS: { value: ExpenseSplitType; label: string }[] = [
  { value: 'EQUAL', label: '총지출 기록' },
  { value: 'BY_ITEM', label: '품목별 기록' },
];

type ExpenseSplitTypeTabsProps = {
  value: ExpenseSplitType;
  onChange: (value: ExpenseSplitType) => void;
};

export function ExpenseSplitTypeTabs({
  value,
  onChange: handleChange,
}: ExpenseSplitTypeTabsProps) {
  return (
    <View className="mb-24 flex-row">
      {SPLIT_TYPE_OPTIONS.map((option) => {
        const isSelected = value === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={() => handleChange(option.value)}
            className={`h-40 flex-1 items-center justify-center border-b ${isSelected ? 'border-black' : 'border-gray-2'}`}
          >
            <Text
              className={`text-label-1 ${isSelected ? 'text-strong font-medium' : 'text-secondary'}`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
