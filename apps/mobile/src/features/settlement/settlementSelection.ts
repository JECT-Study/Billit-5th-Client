import type { ExpenseSummary } from '@/features/expense/expenseSchema';
import {
  toExpenseDateQuery,
  type TripExpenseFilter,
} from '@/features/trip/detail/tripExpenseFilter';

export const MAX_SETTLEMENT_EXPENSES = 512;

export function isSettlementExpenseVisible(
  expense: ExpenseSummary,
  ownPreparationId: string | null,
) {
  return (
    !expense.settlementId ||
    (ownPreparationId !== null && expense.settlementId === ownPreparationId)
  );
}

export function isSettlementExpenseSelectable(
  expense: ExpenseSummary,
  ownPreparationId: string | null,
) {
  return (
    isSettlementExpenseVisible(expense, ownPreparationId) &&
    !expense.isEditLocked
  );
}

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

export function getSelectableSettlementExpenses(
  expenses: ExpenseSummary[],
  filter: TripExpenseFilter,
  ownPreparationId: string | null,
) {
  return filterSettlementExpenses(expenses, filter).filter((expense) =>
    isSettlementExpenseSelectable(expense, ownPreparationId),
  );
}

export function checkSettlementExpense(
  latestExpenses: ExpenseSummary[],
  expenseId: string,
  ownPreparationId: string | null,
): 'missing' | 'locked' | 'selectable' {
  const latest = latestExpenses.find(
    (expense) => expense.expenseId === expenseId,
  );
  if (!latest || !isSettlementExpenseVisible(latest, ownPreparationId))
    return 'missing';
  return latest.isEditLocked ? 'locked' : 'selectable';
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
