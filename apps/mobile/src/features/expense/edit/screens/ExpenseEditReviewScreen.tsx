import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  calculateEqualShares,
  decimalString,
  parseDecimal,
} from '@/features/expense/creation/expenseCalculation';
import {
  formatExpenseAmount,
  formatKrwAmount,
} from '@/features/expense/creation/expenseDisplay';
import { formatExpenseMemberName } from '@/features/expense/detail/expenseDetailDisplay';
import type { ExpenseRequest } from '@/features/expense/services/expenseApi';
import type { Participant } from '@/features/trip/tripDetailSchema';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { GradientText } from '@/shared/ui/GradientText';
import { CaretLeftMdIcon, CloseMdIcon, UserFillIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS, SHADOW } from '@/theme/theme.generated';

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

// TODO(EXP-FORM): 품목별 입력 머지 후 등록 폼과 공통화
export function ExpenseEditReviewScreen({
  request,
  participants,
  currentMemberId,
  isBusy,
  error,
  onSave,
  onBack,
  onClose,
}: ExpenseEditReviewScreenProps) {
  const [isCloseDialogVisible, setIsCloseDialogVisible] = useState(false);
  const original = parseDecimal(request.originalAmount) ?? 0n;
  const discount = parseDecimal(request.discountAmount) ?? 0n;
  const shares = calculateEqualShares(
    original,
    discount,
    parseDecimal(request.exchangeRate) ?? 0n,
    request.currency,
    request.tripMemberIds,
  );
  const total = decimalString(original - discount);

  // 저장 중에는 하드웨어 뒤로가기를 막고, 그 밖에는 수정 폼으로 돌아간다.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (!isBusy) onBack();
          return true;
        },
      );
      return () => subscription.remove();
    }, [isBusy, onBack]),
  );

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
    onClose();
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      <View className="h-[44px] flex-row items-center px-14">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
          accessibilityState={{ disabled: isBusy }}
          disabled={isBusy}
          onPress={handleBack}
          className="h-[44px] w-[44px] items-center justify-center"
        >
          <CaretLeftMdIcon />
        </Pressable>
        <Text
          accessibilityRole="header"
          className="text-body-1 text-strong flex-1 text-center font-semibold"
        >
          지출 내역 수정하기
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="지출 내역 수정 닫기"
          accessibilityState={{ disabled: isBusy }}
          disabled={isBusy}
          onPress={handleOpenCloseDialog}
          className="h-[44px] w-[44px] items-center justify-center"
        >
          <CloseMdIcon />
        </Pressable>
      </View>
      <ScrollView
        contentContainerClassName="px-24 pt-32 pb-24"
        showsVerticalScrollIndicator={false}
      >
        <GradientText
          text="수정된 정산 미리보기"
          size="heading-1"
          family="suit-semibold"
          className="text-heading-1 font-semibold"
          startColor={COLORS['gray-8']}
          endColor={COLORS['teal-gradient-end']}
          accessibilityRole="header"
        />
        <Text className="text-headline-1 text-strong mt-16 font-semibold">
          {request.name}, {formatExpenseAmount(total, request.currency)}
        </Text>
        <View className="mt-40">
          {shares.map((share) => (
            <View
              key={share.id}
              className="border-gray-2 flex-row items-center justify-between border-b px-4 py-8"
            >
              <View className="flex-1 flex-row items-center gap-6 py-2 pr-10">
                <View
                  className="bg-gray-3 h-32 w-32 items-center justify-center rounded-full"
                  style={{ boxShadow: SHADOW['inner-glow'] }}
                >
                  <UserFillIcon size={16} color={COLORS.white} />
                </View>
                <Text
                  numberOfLines={1}
                  className="text-label-1 text-gray-7 flex-1 font-semibold"
                >
                  {formatExpenseMemberName(
                    participants,
                    share.id,
                    currentMemberId,
                  )}
                </Text>
              </View>
              <View className="items-end gap-2">
                <Text className="text-body-1 text-strong font-semibold">
                  {formatExpenseAmount(share.amount, request.currency)}
                </Text>
                <Text className="text-caption-1 text-strong font-semibold">
                  {formatKrwAmount(share.amountKrw)}
                </Text>
              </View>
            </View>
          ))}
        </View>
        {error ? (
          <Text
            accessibilityRole="alert"
            className="text-label-1 text-red-alert-dark mt-16"
          >
            {error}
          </Text>
        ) : null}
      </ScrollView>
      <View className="px-24 pb-20 pt-8">
        <Button
          label={isBusy ? '저장 중...' : '수정 저장하기'}
          onPress={handleSave}
          isDisabled={isBusy}
        />
      </View>
      <ConfirmDialog
        visible={isCloseDialogVisible}
        title="지출 내역 수정을 그만둘까요?"
        description="수정한 내용은 저장되지 않아요."
        cancelLabel="취소"
        confirmLabel="그만두기"
        onCancel={handleCancelClose}
        onConfirm={handleConfirmClose}
      />
    </SafeAreaView>
  );
}
