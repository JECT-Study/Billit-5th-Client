import { useLocalSearchParams } from 'expo-router';

import { ExpenseCreateScreen } from '@/features/expense';

export default function ExpenseCreateRoute() {
  const { tripId, receiptUri, receiptResult } = useLocalSearchParams<{
    tripId?: string;
    receiptUri?: string;
    receiptResult?: string;
  }>();
  return (
    <ExpenseCreateScreen
      tripId={tripId}
      initialReceiptUri={receiptUri}
      initialReceiptResult={receiptResult}
    />
  );
}
