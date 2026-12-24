import { skipToken, useQuery } from '@tanstack/react-query';

import { expenseKeys } from '@/features/expense/expenseKeys';
import { getExpense } from '@/features/expense/services/expenseApi';
import { parseApiError } from '@/lib/apiError';

const MAX_RETRY_COUNT = 3;

// 목록에서 미리 받아 둔 상세를 화면이 열릴 때 다시 요청하지 않도록, 이 시간 동안은 새 값으로 본다.
// 수정 화면은 잠금을 받은 뒤 다시 조회해야 하므로 이 값을 쓰지 않는다.
export const EXPENSE_DETAIL_STALE_TIME = 5 * 1000;

export function shouldRetryExpenseQuery(failureCount: number, error: unknown) {
  const status = parseApiError(error)?.status;
  if (status === 403 || status === 404) return false;
  return failureCount < MAX_RETRY_COUNT;
}

export function useExpenseQuery(
  tripId: string | undefined,
  expenseId: string | undefined,
  { staleTime = 0 }: { staleTime?: number } = {},
) {
  return useQuery({
    queryKey: expenseKeys.detail(tripId ?? '', expenseId ?? ''),
    queryFn:
      tripId && expenseId ? () => getExpense(tripId, expenseId) : skipToken,
    retry: shouldRetryExpenseQuery,
    staleTime,
  });
}
