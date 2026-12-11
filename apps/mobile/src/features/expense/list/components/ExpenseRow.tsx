import { Pressable } from 'react-native';

import { formatExpenseAmount } from '@/features/expense/creation/expenseDisplay';
import type { ExpenseSummary } from '@/features/expense/expenseSchema';
import { Text } from '@/shared/ui/Text';

type ExpenseRowProps = {
  expense: ExpenseSummary;
  onPressIn: (expenseId: string) => void;
  onPress: (expenseId: string) => void;
};

export function ExpenseRow({ expense, onPressIn, onPress }: ExpenseRowProps) {
  const amount = formatExpenseAmount(expense.amount, expense.currency);

  function handlePressIn() {
    onPressIn(expense.expenseId);
  }

  function handlePress() {
    onPress(expense.expenseId);
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${expense.name}, ${amount}`}
      onPressIn={handlePressIn}
      onPress={handlePress}
      className="border-gray-2 flex-row items-center justify-between gap-12 border-b py-12"
    >
      <Text
        numberOfLines={1}
        className="text-label-1 shrink font-medium text-sky-100"
      >
        {expense.name}
      </Text>
      <Text className="text-label-1 text-strong font-medium">{amount}</Text>
    </Pressable>
  );
}
