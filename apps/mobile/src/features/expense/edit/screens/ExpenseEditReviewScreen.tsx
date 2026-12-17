import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { BackHandler } from 'react-native';

import { ExpenseReviewContent } from '@/features/expense/shared/components/ExpenseReviewContent';
import type { ExpenseRequest } from '@/features/expense/services/expenseApi';
import type { Participant } from '@/features/trip/tripDetailSchema';

type ExpenseEditReviewScreenProps = {
  request: ExpenseRequest;
  participants: Participant[];
  currentMemberId: string | null;
  isBusy: boolean;
  error: string;
  onSave: () => void;
  onBack: () => void;
  onClose: () => void;
};

export function ExpenseEditReviewScreen({
  request,
  participants,
  currentMemberId,
  isBusy,
  error,
  onSave: handleSave,
  onBack: handleBack,
  onClose: handleClose,
}: ExpenseEditReviewScreenProps) {
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (!isBusy) handleBack();
          return true;
        },
      );
      return () => subscription.remove();
    }, [isBusy, handleBack]),
  );

  return (
    <ExpenseReviewContent
      title="지출 내역 수정하기"
      previewTitle="지출 수정 미리보기"
      closeAccessibilityLabel="지출 내역 수정 닫기"
      closeDialog={{
        title: '지출 내역 수정을 그만둘까요?',
        description: '수정한 내용은 저장되지 않아요.',
        confirmLabel: '그만두기',
      }}
      request={request}
      participants={participants}
      currentMemberId={currentMemberId}
      error={error}
      saveLabel={isBusy ? '저장 중...' : '수정 저장하기'}
      isLeaveDisabled={isBusy}
      isSaveDisabled={isBusy}
      onBack={handleBack}
      onSave={handleSave}
      onConfirmClose={handleClose}
    />
  );
}
