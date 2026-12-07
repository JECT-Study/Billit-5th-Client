import { useLocalSearchParams } from 'expo-router';

import { ExpenseCreateScreen } from '@/features/expense';

export default function ExpenseCreateRoute() {
  const { tripId, receiptUri } = useLocalSearchParams<{
    tripId?: string;
    receiptUri?: string;
  }>();
  return <ExpenseCreateScreen tripId={tripId} initialReceiptUri={receiptUri} />;
}
