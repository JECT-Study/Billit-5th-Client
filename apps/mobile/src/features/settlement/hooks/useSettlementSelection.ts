import { useCallback, useReducer, useState } from 'react';

import type { ExpenseSummary } from '@/features/expense/expenseSchema';
import {
  filterSettlementExpenses,
  getSelectableSettlementExpenses,
  toggleSettlementExpense,
} from '@/features/settlement/settlementSelection';
import {
  ALL_EXPENSE_FILTER,
  tripExpenseFilterReducer,
  type TripExpenseFilterAction,
} from '@/features/trip/detail/tripExpenseFilter';

export function useSettlementSelection(
  expenses: ExpenseSummary[],
  initialIds: string[] = [],
  ownPreparationId: string | null = null,
) {
  const [filter, dispatch] = useReducer(
    tripExpenseFilterReducer,
    ALL_EXPENSE_FILTER,
  );
  const [selection, setSelected] = useState<Set<string>>(
    () => new Set(initialIds),
  );
  const filteredExpenses = filterSettlementExpenses(expenses, filter);
  const validIds = new Set(
    getSelectableSettlementExpenses(expenses, filter, ownPreparationId).map(
      (expense) => expense.expenseId,
    ),
  );
  const selected = new Set([...selection].filter((id) => validIds.has(id)));

  const changeFilter = useCallback((action: TripExpenseFilterAction) => {
    dispatch(action);
    setSelected(new Set());
  }, []);

  function toggle(expense: ExpenseSummary) {
    setSelected(toggleSettlementExpense(selected, expense.expenseId));
  }

  function select(expenseId: string) {
    setSelected((prev) => new Set(prev).add(expenseId));
  }

  function deselect(expenseIds: string[]) {
    setSelected((prev) => {
      const next = new Set(prev);
      expenseIds.forEach((expenseId) => next.delete(expenseId));
      return next;
    });
  }

  function selectAll(expenseIds: string[]) {
    setSelected(new Set(expenseIds));
  }

  function clear() {
    setSelected(new Set());
  }

  return {
    filter,
    selected,
    filteredExpenses,
    changeFilter,
    toggle,
    select,
    deselect,
    selectAll,
    clear,
  };
}
