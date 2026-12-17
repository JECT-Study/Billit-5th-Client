import { Pressable, ScrollView, View } from 'react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExpenseReviewShareList } from '@/features/expense/shared/components/ExpenseReviewShareList';
import type { ExpenseRequest } from '@/features/expense/services/expenseApi';
import { useBlockLeavingWhileBusy } from '@/features/expense/shared/hooks/useBlockLeavingWhileBusy';
import { useCreateExpenseMutation } from '@/features/expense/creation/hooks/useCreateExpenseMutation';
import { formatExpenseAmount } from '@/features/expense/shared/expenseDisplay';
import type { Participant } from '@/features/trip/tripDetailSchema';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { GradientText } from '@/shared/ui/GradientText';
import { CaretLeftMdIcon, CloseMdIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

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
  onBack,
  onDone,
  onSaved,
  onRejected,
}: Props) {
  const { isBusy, isUncertain, error, isSaved, save } =
    useCreateExpenseMutation(tripId, request, idempotencyKey);
  const [isCancelDialogVisible, setIsCancelDialogVisible] = useState(false);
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
  const total = request.amount;

  async function handleSave() {
    const result = await save();
    if (result?.rejected) {
      allowLeave.current = true;
      onRejected(result.message);
    }
  }

  function handleBack() {
    onBack();
  }
  function handleOpenCancelDialog() {
    setIsCancelDialogVisible(true);
  }
  function handleCancelDialog() {
    setIsCancelDialogVisible(false);
  }
  function handleDiscard() {
    setIsCancelDialogVisible(false);
    onDone();
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      <View className="h-[44px] flex-row items-center px-14">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
          accessibilityState={{ disabled: isBusy || isUncertain || isSaved }}
          disabled={isBusy || isUncertain || isSaved}
          onPress={handleBack}
          className="h-[44px] w-[44px] items-center justify-center"
        >
          <CaretLeftMdIcon />
        </Pressable>
        <Text
          accessibilityRole="header"
          className="text-body-1 text-strong flex-1 text-center font-semibold"
        >
          지출 추가하기
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="지출 추가 닫기"
          accessibilityState={{ disabled: isBusy || isUncertain || isSaved }}
          disabled={isBusy || isUncertain || isSaved}
          onPress={handleOpenCancelDialog}
          className="h-[44px] w-[44px] items-center justify-center"
        >
          <CloseMdIcon />
        </Pressable>
      </View>
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-24 pt-32 pb-24"
        showsVerticalScrollIndicator={false}
      >
        <GradientText
          text="지출 추가 미리보기"
          size="heading-1"
          family="suit-semibold"
          className="text-heading-1 font-semibold"
          startColor={COLORS['gray-8']}
          endColor={COLORS['teal-gradient-end']}
          accessibilityRole="header"
        />
        <Text className="text-headline-1 text-strong mt-30 font-semibold">
          {request.name}, {formatExpenseAmount(total, request.currency)}
        </Text>
        <View className="mt-30">
          <ExpenseReviewShareList
            request={request}
            participants={participants}
            currentMemberId={currentMemberId}
          />
        </View>
        {error ? (
          <Text
            accessibilityRole="alert"
            className="text-label-1 text-red-alert-dark"
          >
            {error}
          </Text>
        ) : null}
      </ScrollView>
      <View className="flex-row gap-12 px-24 pb-20 pt-8">
        <View style={{ flex: 1, minWidth: 0 }}>
          <Button
            label="이전"
            variant="light"
            onPress={handleBack}
            isDisabled={isBusy || isUncertain || isSaved}
          />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Button
            label={isBusy || isSaved ? '저장 중...' : '저장'}
            onPress={handleSave}
            isDisabled={isBusy || isSaved}
          />
        </View>
      </View>
      <ConfirmDialog
        visible={isCancelDialogVisible}
        title="지출 추가를 취소할까요?"
        description={'모든 정보가 영구적으로 삭제되며\n복원할 수 없습니다.'}
        cancelLabel="취소"
        confirmLabel="삭제하기"
        onCancel={handleCancelDialog}
        onConfirm={handleDiscard}
      />
    </SafeAreaView>
  );
}
