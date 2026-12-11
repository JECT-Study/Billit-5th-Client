import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query';

import { expenseKeys } from '@/features/expense/expenseKeys';
import {
  flattenExpensePages,
  getNextExpensePageParam,
} from '@/features/expense/list/expenseList';
import { getExpenses } from '@/features/expense/services/expenseApi';

export const EXPENSE_LIST_PAGE_SIZE = 20;

// 미리 받아 둔 지출 목록을 여행방 상세의 목록이 그려질 때 다시 요청하지 않도록, 이 시간 동안은 새 값으로 본다.
// 정산 대상 선택처럼 최신 잠금 상태가 필요한 화면은 이 값을 쓰지 않는다.
export const EXPENSE_LIST_STALE_TIME = 5 * 1000;

type ExpenseDateQuery = { fromDate?: string; toDate?: string };

// 화면과 미리 불러오기가 같은 설정을 쓰도록 한곳에 둔다.
export function expensesQueryOptions(
  tripId: string,
  dateQuery: ExpenseDateQuery,
) {
  return infiniteQueryOptions({
    queryKey: expenseKeys.list(tripId, dateQuery),
    queryFn: ({ pageParam }) =>
      getExpenses(tripId, {
        ...dateQuery,
        page: pageParam,
        size: EXPENSE_LIST_PAGE_SIZE,
      }),
    initialPageParam: 0,
    getNextPageParam: getNextExpensePageParam,
    select: (data) => flattenExpensePages(data.pages),
  });
}

export function useExpensesQuery(tripId: string, dateQuery: ExpenseDateQuery) {
  return useInfiniteQuery({
    ...expensesQueryOptions(tripId, dateQuery),
    staleTime: EXPENSE_LIST_STALE_TIME,
  });
}
