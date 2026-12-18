import { useCallback, useEffect, useRef } from 'react';

import { ExpenseReviewContent } from '@/features/expense/shared/components/ExpenseReviewContent';
import type { ExpenseRequest } from '@/features/expense/services/expenseApi';
import { useBlockLeavingWhileBusy } from '@/features/expense/shared/hooks/useBlockLeavingWhileBusy';
import { useCreateExpenseMutation } from '@/features/expense/creation/hooks/useCreateExpenseMutation';
import type { Participant } from '@/features/trip/tripDetailSchema';

type Props = {
  tripId: string;
  request: ExpenseRequest;
  idempotencyKey: string;
  participants: Participant[];
  currentMemberId: string | null;
  onBack: () => void;
  onDone: () => void;
  onSaved: () => void;
  onRejected: (message: string) => void;
};

export function ExpenseReviewScreen({
  tripId,
  request,
  idempotencyKey,
  participants,
  currentMemberId,
  onBack: handleBack,
  onDone: handleDone,
  onSaved,
  onRejected,
}: Props) {
  const { isBusy, isUncertain, error, isSaved, save } =
    useCreateExpenseMutation(tripId, request, idempotencyKey);
  const didNavigate = useRef(false);
  const allowLeave = useRef(false);
  const shouldBlockNavigation = useCallback(() => !allowLeave.current, []);
  useBlockLeavingWhileBusy(
    isBusy || isUncertain || isSaved,
    shouldBlockNavigation,
  );
  useEffect(() => {
    if (!isSaved || isBusy || didNavigate.current) return;
    didNavigate.current = true;
    allowLeave.current = true;
    onSaved();
  }, [isSaved, isBusy, onSaved]);

  async function handleSave() {
    const result = await save();
    if (result?.rejected) {
      allowLeave.current = true;
      onRejected(result.message);
    }
  }

  return (
    <ExpenseReviewContent
      title="지출 추가하기"
      previewTitle="지출 추가 미리보기"
      closeAccessibilityLabel="지출 추가 닫기"
      closeDialog={{
        title: '지출 추가를 취소할까요?',
        description: '모든 정보가 영구적으로 삭제되며\n복원할 수 없습니다.',
        confirmLabel: '삭제하기',
      }}
      request={request}
      participants={participants}
      currentMemberId={currentMemberId}
      error={error}
      saveLabel={isBusy || isSaved ? '저장 중...' : '저장'}
      isLeaveDisabled={isBusy || isUncertain || isSaved}
      isSaveDisabled={isBusy || isSaved}
      onBack={handleBack}
      onSave={() => void handleSave()}
      onConfirmClose={handleDone}
    />
  );
}
