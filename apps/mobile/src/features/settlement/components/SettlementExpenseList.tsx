import { View } from 'react-native';

import type { ExpenseSummary } from '@/features/expense/expenseSchema';
import { groupExpensesByDate } from '@/features/expense/list/expenseList';
import { SettlementExpenseRow } from '@/features/settlement/components/SettlementExpenseRow';
import { Text } from '@/shared/ui/Text';

type Props = {
  expenses: ExpenseSummary[];
  isSelected: (expense: ExpenseSummary) => boolean;
  onPress: (expense: ExpenseSummary) => void;
};

export function SettlementExpenseList({
  expenses,
  isSelected,
  onPress,
}: Props) {
  const handlePress = onPress;
  return (
    <View>
      {groupExpensesByDate(expenses).map((group) => (
        <View key={group.date}>
          <Text className="text-label-1 text-gray-4 pt-18 px-24 pb-6 font-semibold">
            {group.date.slice(5).replace('-', '.')}
          </Text>
          {group.expenses.map((expense) => (
            <SettlementExpenseRow
              key={expense.expenseId}
              expense={expense}
              selected={isSelected(expense)}
              onPress={handlePress}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
