import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { BackHandler } from 'react-native';

import type { ExpenseRequest } from '@/features/expense/services/expenseApi';
import {
  completeExpenseTracking,
  failExpenseTracking,
} from '@/features/expense/creation/expenseTracking';
import { createExpenseSubmission } from '@/features/expense/creation/services/expenseSubmission';
import { exchangeRateKeys } from '@/features/exchangeRate/exchangeRateKeys';
import { requestNotificationPermissionAfterExpenseCreated } from '@/features/notification/services/notificationPermission';
import { tripKeys } from '@/features/trip/tripKeys';
import { parseApiError } from '@/lib/apiError';
import { reportError } from '@/lib/sentry';

export function useCreateExpenseMutation(
  tripId: string,
  request: ExpenseRequest,
  key: string,
) {
  const queryClient = useQueryClient();
  const inFlight = useRef(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isUncertain, setIsUncertain] = useState(false);
  const [error, setError] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [submission] = useState(() =>
    createExpenseSubmission(tripId, request, key, () => {
      setIsUncertain(false);
      setIsSaved(true);
      completeExpenseTracking(request.splitType);
      void requestNotificationPermissionAfterExpenseCreated();
      void queryClient.invalidateQueries({ queryKey: tripKeys.all });
      void queryClient.invalidateQueries({
        queryKey: exchangeRateKeys.all(tripId),
      });
    }),
  );

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener(
        'hardwareBackPress',
        () => isBusy || isUncertain || isSaved,
      );
      return () => sub.remove();
    }, [isBusy, isUncertain, isSaved]),
  );

  async function save() {
    if (inFlight.current) return;
    inFlight.current = true;
    setIsBusy(true);
    setError('');
    try {
      await submission.submit();
    } catch (cause) {
      reportError(cause);
      failExpenseTracking(cause);
      const apiError = parseApiError(cause);
      const status = apiError?.status;
      if (status && status >= 400 && status < 500) {
        setIsUncertain(false);
        return {
          rejected: true as const,
          message:
            apiError?.message ??
            '지출을 저장하지 못했어요. 입력 내용을 확인해주세요.',
        };
      }
      setIsUncertain(true);
      setError('저장 결과를 확인하지 못했어요. 저장 버튼을 다시 눌러주세요.');
    } finally {
      inFlight.current = false;
      setIsBusy(false);
    }
  }

  return { isBusy, isUncertain, isSaved, error, save };
}
