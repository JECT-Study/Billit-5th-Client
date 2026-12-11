import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { expenseKeys } from '@/features/expense/expenseKeys';
import { getAllExpenses } from '@/features/expense/list/hooks/useExpenseDatesQuery';
import {
  EXPENSE_LIST_STALE_TIME,
  expensesQueryOptions,
} from '@/features/expense/list/hooks/useExpensesQuery';

function ignore() {
  // 에러를 일부러 무시한다
}

/**
 * 여행방 상세의 지출 목록과 날짜 목록을 미리 불러온다.
 * 같은 쿼리 키라서 이후 화면은 진행 중이거나 받아 둔 요청을 그대로 쓴다.
 */
export function prefetchTripExpenses(queryClient: QueryClient, tripId: string) {
  queryClient
    .prefetchInfiniteQuery({
      ...expensesQueryOptions(tripId, {}),
      staleTime: EXPENSE_LIST_STALE_TIME,
    })
    .catch(ignore);
  queryClient
    .prefetchQuery({
      queryKey: expenseKeys.dates(tripId),
      queryFn: () => getAllExpenses(tripId),
      staleTime: EXPENSE_LIST_STALE_TIME,
    })
    .catch(ignore);
}

// 여행방 상세가 열리자마자 지출 목록과 날짜 목록을 함께 불러온다.
export function usePrefetchTripExpenses(tripId: string | undefined) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (tripId) prefetchTripExpenses(queryClient, tripId);
  }, [queryClient, tripId]);
}
