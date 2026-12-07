import { Stack, useGlobalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ExpenseEditScreen } from '@/features/expense';

type ExpenseEditParams = {
  tripId?: string;
  expenseId?: string;
  lockToken?: string;
  expiresAt?: string;
};

export default function ExpenseEditLayout() {
  const params = useGlobalSearchParams<ExpenseEditParams>();
  // 잠금 토큰은 수정 화면에 들어올 때만 받으므로, 미리보기로 이동해 주소가 바뀌어도 처음 값을 유지한다.
  const [{ tripId, expenseId, lockToken, expiresAt }] = useState(params);
  return (
    <ExpenseEditScreen
      tripId={tripId}
      expenseId={expenseId}
      lockToken={lockToken}
      expiresAt={expiresAt}
    >
      <Stack screenOptions={{ headerShown: false }} />
    </ExpenseEditScreen>
  );
}
