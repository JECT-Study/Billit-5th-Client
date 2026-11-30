import { skipToken, useQuery } from '@tanstack/react-query';

import { expenseKeys } from '@/features/expense/expenseKeys';
import { getExpense } from '@/features/expense/services/expenseApi';
import { parseApiError } from '@/lib/apiError';

const MAX_RETRY_COUNT = 3;

export function shouldRetryExpenseQuery(failureCount: number, error: unknown) {
  const status = parseApiError(error)?.status;
  if (status === 403 || status === 404) return false;
  return failureCount < MAX_RETRY_COUNT;
}

export function useExpenseQuery(
  tripId: string | undefined,
  expenseId: string | undefined,
) {
  return useQuery({
    queryKey: expenseKeys.detail(tripId ?? '', expenseId ?? ''),
    queryFn:
      tripId && expenseId ? () => getExpense(tripId, expenseId) : skipToken,
    retry: shouldRetryExpenseQuery,
  });
}
