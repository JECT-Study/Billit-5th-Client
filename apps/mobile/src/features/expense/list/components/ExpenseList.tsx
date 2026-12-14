import { router } from 'expo-router';
import { View } from 'react-native';

import { usePrefetchExpense } from '@/features/expense/detail/hooks/usePrefetchExpense';
import { ExpenseRow } from '@/features/expense/list/components/ExpenseRow';
import type { ExpenseSummary } from '@/features/expense/expenseSchema';
import { groupExpensesByDate } from '@/features/expense/list/expenseList';
import { Text } from '@/shared/ui/Text';

type ExpenseListProps = {
  tripId: string;
  expenses: ExpenseSummary[];
};

// 바깥 ScrollView 안에 그려지므로 FlatList 대신 map으로 그린다(중첩 VirtualizedList 방지).
export function ExpenseList({ tripId, expenses }: ExpenseListProps) {
  const prefetchExpense = usePrefetchExpense(tripId);

  function handlePressInExpense(expenseId: string) {
    prefetchExpense(expenseId);
  }

  function handlePressExpense(expenseId: string) {
    router.push({
      pathname: '/trips/[tripId]/expenses/[expenseId]',
      params: { tripId, expenseId },
    });
  }

  return (
    <View className="gap-12">
      {groupExpensesByDate(expenses).map((group) => (
        <View
          key={group.date}
          className="bg-light-gray rounded-12 px-18 gap-6 pb-2 pt-10"
        >
          <Text className="text-caption-2 text-secondary font-medium">
            {group.title}
          </Text>
          <View>
            {group.expenses.map((expense) => (
              <ExpenseRow
                key={expense.expenseId}
                expense={expense}
                onPressIn={handlePressInExpense}
                onPress={handlePressExpense}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
