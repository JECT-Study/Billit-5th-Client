import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query';

import { expenseKeys } from '@/features/expense/expenseKeys';
import {
  flattenExpensePages,
  getNextExpensePageParam,
} from '@/features/expense/list/expenseList';
import { getExpenses } from '@/features/expense/services/expenseApi';

export const EXPENSE_LIST_PAGE_SIZE = 20;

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
  return useInfiniteQuery(expensesQueryOptions(tripId, dateQuery));
}
