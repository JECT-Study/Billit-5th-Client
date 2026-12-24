import { useLocalSearchParams } from 'expo-router';

import { ExpenseDetailScreen } from '@/features/expense';

export default function ExpenseDetailRoute() {
  const { tripId, expenseId } = useLocalSearchParams<{
    tripId?: string;
    expenseId?: string;
  }>();
  return <ExpenseDetailScreen tripId={tripId} expenseId={expenseId} />;
}
