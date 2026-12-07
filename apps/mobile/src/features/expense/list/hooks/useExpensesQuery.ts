import { useInfiniteQuery } from '@tanstack/react-query';

import { expenseKeys } from '@/features/expense/expenseKeys';
import {
  flattenExpensePages,
  getNextExpensePageParam,
} from '@/features/expense/list/expenseList';
import { getExpenses } from '@/features/expense/services/expenseApi';

export const EXPENSE_LIST_PAGE_SIZE = 20;

type ExpenseDateQuery = { fromDate?: string; toDate?: string };

export function useExpensesQuery(tripId: string, dateQuery: ExpenseDateQuery) {
  return useInfiniteQuery({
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
