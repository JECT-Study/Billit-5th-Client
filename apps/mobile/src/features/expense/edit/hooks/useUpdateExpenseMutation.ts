import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import type { EditLockSession } from '@/features/expense/edit/services/editLockSession';
import {
  submitExpenseUpdate,
  type ExpenseUpdateResult,
} from '@/features/expense/edit/services/expenseUpdateSubmission';
import { expenseKeys } from '@/features/expense/expenseKeys';
import type { ExpenseRequest } from '@/features/expense/services/expenseApi';
import { tripKeys } from '@/features/trip/tripKeys';

const UNCERTAIN_MESSAGE =
  '저장 결과를 확인하지 못했어요. 수정 저장하기를 다시 눌러주세요.';

type UseUpdateExpenseMutationOptions = {
  tripId: string;
  expenseId: string;
  lockToken: string;
  lockSession: EditLockSession;
};

export function useUpdateExpenseMutation({
  tripId,
  expenseId,
  lockToken,
  lockSession,
}: UseUpdateExpenseMutationOptions) {
  const queryClient = useQueryClient();
  const inFlight = useRef(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  async function save(
    request: ExpenseRequest,
  ): Promise<ExpenseUpdateResult | null> {
    if (inFlight.current) return null;
    inFlight.current = true;
    setIsBusy(true);
    setError('');
    try {
      const result = await submitExpenseUpdate({
        tripId,
        expenseId,
        lockToken,
        request,
        isLockValid: lockSession.isValid,
      });
      if (result.status === 'saved') {
        // 다시 조회로 확인한 경우 수정 요청이 실패했을 수도 있어 잠금을 직접 해제한다(이미 해제됐으면 204).
        if (result.isConfirmedByRefetch) lockSession.release();
        else lockSession.markSaved();
        void queryClient.invalidateQueries({
          queryKey: expenseKeys.detail(tripId, expenseId),
        });
        void queryClient.invalidateQueries({
          queryKey: expenseKeys.lists(tripId),
        });
        void queryClient.invalidateQueries({ queryKey: tripKeys.all });
      }
      if (result.status === 'uncertain') setError(UNCERTAIN_MESSAGE);
      return result;
    } finally {
      inFlight.current = false;
      setIsBusy(false);
    }
  }

  return { isBusy, error, save };
}
