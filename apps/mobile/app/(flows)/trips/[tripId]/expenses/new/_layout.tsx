import { Stack, useGlobalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ExpenseCreateScreen } from '@/features/expense';

export default function ExpenseCreateRoute() {
  const params = useGlobalSearchParams<{
    tripId?: string;
    receiptUri?: string;
    receiptResult?: string;
  }>();
  const [{ tripId, receiptUri, receiptResult }] = useState(params);
  return (
    <ExpenseCreateScreen
      tripId={tripId}
      initialReceiptUri={receiptUri}
      initialReceiptResult={receiptResult}
    >
      <Stack screenOptions={{ headerShown: false }} />
    </ExpenseCreateScreen>
  );
}
