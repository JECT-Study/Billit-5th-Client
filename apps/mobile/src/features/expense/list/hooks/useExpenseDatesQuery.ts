import { useQuery } from '@tanstack/react-query';

import { expenseKeys } from '@/features/expense/expenseKeys';
import { EXPENSE_LIST_STALE_TIME } from '@/features/expense/list/hooks/useExpensesQuery';
import { getExpenses } from '@/features/expense/services/expenseApi';
import type { ExpenseSummary } from '@/features/expense/expenseSchema';

// 날짜 전용 API가 없어 필터와 무관하게 전체 페이지를 조회한다
export async function getAllExpenses(
  tripId: string,
): Promise<ExpenseSummary[]> {
  const expenses = new Map<string, ExpenseSummary>();
  let page = 0;
  let hasNext = true;
  while (hasNext) {
    const result = await getExpenses(tripId, { page, size: 100 });
    result.data.forEach((expense) => expenses.set(expense.expenseId, expense));
    hasNext = result.page.hasNext;
    page += 1;
  }
  return [...expenses.values()];
}

export function useAllExpensesQuery(tripId: string) {
  return useQuery({
    queryKey: expenseKeys.dates(tripId),
    queryFn: () => getAllExpenses(tripId),
  });
}

export function useExpenseDatesQuery(tripId: string) {
  return useQuery({
    queryKey: expenseKeys.dates(tripId),
    queryFn: () => getAllExpenses(tripId),
    staleTime: EXPENSE_LIST_STALE_TIME,
    select: (expenses) =>
      [...new Set(expenses.map((expense) => expense.paidDate))].sort(),
  });
}
