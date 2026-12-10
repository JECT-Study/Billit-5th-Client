import type { ExpenseSummary } from '@/features/expense/expenseSchema';
import {
  toExpenseDateQuery,
  type TripExpenseFilter,
} from '@/features/trip/detail/tripExpenseFilter';

export const MAX_SETTLEMENT_EXPENSES = 512;

export function filterSettlementExpenses(
  expenses: ExpenseSummary[],
  filter: TripExpenseFilter,
) {
  const { fromDate, toDate } = toExpenseDateQuery(filter);
  return expenses.filter(
    ({ paidDate }) =>
      (!fromDate || paidDate >= fromDate) && (!toDate || paidDate <= toDate),
  );
}

export function toggleSettlementExpense(
  selected: ReadonlySet<string>,
  expenseId: string,
) {
  const next = new Set(selected);
  if (next.has(expenseId)) next.delete(expenseId);
  else next.add(expenseId);
  return next;
}
