import { Pressable, View } from 'react-native';

import { formatExpenseAmount } from '@/features/expense/creation/expenseDisplay';
import type { ExpenseSummary } from '@/features/expense/expenseSchema';
import { Checkbox } from '@/shared/ui/Checkbox';
import { Text } from '@/shared/ui/Text';

type Props = {
  expense: ExpenseSummary;
  selected: boolean;
  onPress: (expense: ExpenseSummary) => void;
};

export function SettlementExpenseRow({ expense, selected, onPress }: Props) {
  const amount = formatExpenseAmount(expense.amount, expense.currency);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${expense.name}, ${amount}`}
      accessibilityState={{ checked: selected }}
      onPress={() => onPress(expense)}
      className={`border-gray-3 h-[56px] flex-row items-center justify-between gap-12 border-b px-24 ${selected ? 'bg-sky-10' : 'bg-surface-default'}`}
    >
      <View className="flex-1 flex-row items-center gap-10">
        <Checkbox isChecked={selected} />
        <Text
          numberOfLines={1}
          className="text-body-1 text-strong shrink font-medium"
        >
          {expense.name}
        </Text>
      </View>
      <Text className="text-body-1 text-strong font-medium">{amount}</Text>
    </Pressable>
  );
}
