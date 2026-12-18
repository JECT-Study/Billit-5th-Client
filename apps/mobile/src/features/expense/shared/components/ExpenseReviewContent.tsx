import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatExpenseAmount } from '@/features/expense/shared/expenseDisplay';
import { ExpenseReviewShareList } from '@/features/expense/shared/components/ExpenseReviewShareList';
import type { ExpenseRequest } from '@/features/expense/services/expenseApi';
import type { Participant } from '@/features/trip/tripDetailSchema';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { GradientText } from '@/shared/ui/GradientText';
import { CaretLeftMdIcon, CloseMdIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type ExpenseReviewCloseDialog = {
  title: string;
  description: string;
  confirmLabel: string;
};

type ExpenseReviewContentProps = {
  title: string;
  previewTitle: string;
  closeAccessibilityLabel: string;
  closeDialog: ExpenseReviewCloseDialog;
  request: ExpenseRequest;
  participants: Participant[];
  currentMemberId: string | null;
  error: string;
  saveLabel: string;
  // 저장 중이거나 결과를 기다리는 동안에는 뒤로 가거나 닫을 수 없다.
  isLeaveDisabled: boolean;
  isSaveDisabled: boolean;
  onBack: () => void;
  onSave: () => void;
  onConfirmClose: () => void;
};

/** 지출 등록과 수정이 같이 쓰는 미리보기 화면. 저장 동작은 화면마다 따로 넘긴다. */
export function ExpenseReviewContent({
  title,
  previewTitle,
  closeAccessibilityLabel,
  closeDialog,
  request,
  participants,
  currentMemberId,
  error,
  saveLabel,
  isLeaveDisabled,
  isSaveDisabled,
  onBack,
  onSave,
  onConfirmClose,
}: ExpenseReviewContentProps) {
  const [isCloseDialogVisible, setIsCloseDialogVisible] = useState(false);

  function handleBack() {
    onBack();
  }
  function handleSave() {
    onSave();
  }
  function handleOpenCloseDialog() {
    setIsCloseDialogVisible(true);
  }
  function handleCancelClose() {
    setIsCloseDialogVisible(false);
  }
  function handleConfirmClose() {
    setIsCloseDialogVisible(false);
    onConfirmClose();
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      <View className="h-[44px] flex-row items-center px-14">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
          accessibilityState={{ disabled: isLeaveDisabled }}
          disabled={isLeaveDisabled}
          onPress={handleBack}
          className="h-[44px] w-[44px] items-center justify-center"
        >
          <CaretLeftMdIcon />
        </Pressable>
        <Text
          accessibilityRole="header"
          className="text-body-1 text-strong flex-1 text-center font-semibold"
        >
          {title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeAccessibilityLabel}
          accessibilityState={{ disabled: isLeaveDisabled }}
          disabled={isLeaveDisabled}
          onPress={handleOpenCloseDialog}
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
          text={previewTitle}
          size="heading-1"
          family="suit-semibold"
          className="text-heading-1 font-semibold"
          startColor={COLORS['gray-8']}
          endColor={COLORS['teal-gradient-end']}
          accessibilityRole="header"
        />
        <Text className="text-headline-1 text-strong mt-30 font-semibold">
          {request.name},{' '}
          {formatExpenseAmount(request.amount, request.currency)}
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
            isDisabled={isLeaveDisabled}
          />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Button
            label={saveLabel}
            onPress={handleSave}
            isDisabled={isSaveDisabled}
          />
        </View>
      </View>
      <ConfirmDialog
        visible={isCloseDialogVisible}
        title={closeDialog.title}
        description={closeDialog.description}
        cancelLabel="취소"
        confirmLabel={closeDialog.confirmLabel}
        onCancel={handleCancelClose}
        onConfirm={handleConfirmClose}
      />
    </SafeAreaView>
  );
}
