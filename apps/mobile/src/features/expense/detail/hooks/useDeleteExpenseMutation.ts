import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import {
  getExpenseDeleteOutcome,
  type ExpenseDeleteOutcome,
} from '@/features/expense/detail/expenseDelete';
import { expenseKeys } from '@/features/expense/expenseKeys';
import { deleteExpense } from '@/features/expense/services/expenseApi';
import { tripKeys } from '@/features/trip/tripKeys';
import { reportError } from '@/lib/sentry';

export function useDeleteExpenseMutation(tripId: string, expenseId: string) {
  const queryClient = useQueryClient();
  const inFlight = useRef(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // 상세 쿼리는 무효화하지 않는다. 화면을 떠나기 전에 다시 조회하면 404로 "삭제된 지출" 안내가 뜬다.
  function refreshAfterDelete() {
    void queryClient.invalidateQueries({
      queryKey: expenseKeys.lists(tripId),
    });
    void queryClient.invalidateQueries({ queryKey: tripKeys.detail(tripId) });
    void queryClient.invalidateQueries({ queryKey: tripKeys.lists() });
  }

  function removeDeletedExpense() {
    queryClient.removeQueries({
      queryKey: expenseKeys.detail(tripId, expenseId),
    });
  }

  async function remove(): Promise<ExpenseDeleteOutcome | null> {
    if (inFlight.current) return null;
    inFlight.current = true;
    setIsDeleting(true);
    try {
      await deleteExpense(tripId, expenseId);
      refreshAfterDelete();
      return { isDeleted: true };
    } catch (cause) {
      reportError(cause);
      const outcome = getExpenseDeleteOutcome(cause);
      if (outcome.isDeleted) refreshAfterDelete();
      return outcome;
    } finally {
      inFlight.current = false;
      setIsDeleting(false);
    }
  }

  return { isDeleting, remove, removeDeletedExpense };
}
