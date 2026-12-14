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
  const [isFilterSelection, setFilterSelection] = useState(false);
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
    setFilterSelection(false);
  }, []);

  function toggle(expense: ExpenseSummary) {
    setSelected(toggleSettlementExpense(selected, expense.expenseId));
  }

  function select(expenseId: string) {
    setSelected((prev) => new Set(prev).add(expenseId));
  }

  function selectAll(expenseIds: string[]) {
    setSelected(new Set(expenseIds));
    setFilterSelection(true);
  }

  function clear() {
    setSelected(new Set());
    setFilterSelection(false);
  }

  return {
    filter,
    selected,
    isFilterSelection,
    filteredExpenses,
    changeFilter,
    toggle,
    select,
    selectAll,
    clear,
  };
}
