import { useLocalSearchParams } from 'expo-router';

import { ExpenseEditScreen } from '@/features/expense';

export default function ExpenseEditRoute() {
  const { tripId, expenseId, lockToken, expiresAt } = useLocalSearchParams<{
    tripId?: string;
    expenseId?: string;
    lockToken?: string;
    expiresAt?: string;
  }>();
  return (
    <ExpenseEditScreen
      tripId={tripId}
      expenseId={expenseId}
      lockToken={lockToken}
      expiresAt={expiresAt}
    />
  );
}
