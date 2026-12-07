import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { createEditLockSession } from '@/features/expense/edit/services/editLockSession';

type UseEditLockOptions = {
  tripId: string;
  expenseId: string;
  lockToken: string;
  expiresAt: string;
  // 처음 받은 함수를 계속 쓰므로 useCallback 등으로 고정된 함수를 넘긴다.
  onInvalid: () => void;
};

export function useEditLock({
  tripId,
  expenseId,
  lockToken,
  expiresAt,
  onInvalid,
}: UseEditLockOptions) {
  const [session] = useState(() =>
    createEditLockSession({
      tripId,
      expenseId,
      lockToken,
      expiresAt,
      onInvalid,
    }),
  );

  useEffect(() => {
    session.start();
    // 앱이 백그라운드에 있는 동안 타이머가 멈출 수 있어 돌아오면 바로 연장한다.
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') void session.extend();
    });
    return () => {
      subscription.remove();
      session.release();
    };
  }, [session]);

  return session;
}
