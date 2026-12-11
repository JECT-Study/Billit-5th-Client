import { useCallback, useReducer, useState } from 'react';

import type { ExpenseSummary } from '@/features/expense/expenseSchema';
import {
  filterSettlementExpenses,
  isSettlementExpenseSelectable,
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
  const [isFilterSelection, setFilterSelection] = useState(false);
  const filteredExpenses = filterSettlementExpenses(expenses, filter);
  const validIds = new Set(
    filteredExpenses
      .filter((expense) =>
        isSettlementExpenseSelectable(expense, ownPreparationId),
      )
      .map((expense) => expense.expenseId),
  );
  const selected = new Set([...selection].filter((id) => validIds.has(id)));

  const changeFilter = useCallback((action: TripExpenseFilterAction) => {
    dispatch(action);
    setSelected(new Set());
    setFilterSelection(false);
  }, []);

  function toggle(expense: ExpenseSummary) {
    setSelected(toggleSettlementExpense(selected, expense.expenseId));
  }

  function toggleAll() {
    const selectable = filteredExpenses.filter((expense) =>
      isSettlementExpenseSelectable(expense, ownPreparationId),
    );
    const isAllSelected =
      selectable.length > 0 &&
      selectable.every((expense) => selected.has(expense.expenseId));
    setSelected(
      isAllSelected
        ? new Set()
        : new Set(selectable.map((expense) => expense.expenseId)),
    );
    setFilterSelection(!isAllSelected);
  }

  return {
    filter,
    selected,
    isFilterSelection,
    filteredExpenses,
    changeFilter,
    toggle,
    toggleAll,
  };
}
