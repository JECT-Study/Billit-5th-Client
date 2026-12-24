import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { EXPENSE_DETAIL_STALE_TIME } from '@/features/expense/detail/hooks/useExpenseQuery';
import { expenseKeys } from '@/features/expense/expenseKeys';
import { getExpense } from '@/features/expense/services/expenseApi';

function ignore() {
  // 에러를 일부러 무시한다. 상세 화면이 다시 요청하고 안내한다.
}

/**
 * 지출 행을 누르는 순간(손을 떼기 전) 상세를 미리 받아 둔다.
 * 같은 쿼리 키라서 상세 화면은 진행 중이거나 받아 둔 요청을 그대로 쓴다.
 */
export function usePrefetchExpense(tripId: string) {
  const queryClient = useQueryClient();

  return useCallback(
    (expenseId: string) => {
      queryClient
        .prefetchQuery({
          queryKey: expenseKeys.detail(tripId, expenseId),
          queryFn: () => getExpense(tripId, expenseId),
          staleTime: EXPENSE_DETAIL_STALE_TIME,
        })
        .catch(ignore);
    },
    [queryClient, tripId],
  );
}
