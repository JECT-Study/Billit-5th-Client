import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { useCurrentMemberId } from '@/features/expense/creation/hooks/useCurrentMemberId';
import { formatExpenseAmount } from '@/features/expense/creation/expenseDisplay';
import { ExpenseDetailInfoCard } from '@/features/expense/detail/components/ExpenseDetailInfoCard';
import { ExpenseDetailSkeleton } from '@/features/expense/detail/components/ExpenseDetailSkeleton';
import { ExpenseItemList } from '@/features/expense/detail/components/ExpenseItemList';
import { ExpenseShareList } from '@/features/expense/detail/components/ExpenseShareList';
import {
  getExpenseDetailNotice,
  type ExpenseDetailNotice,
} from '@/features/expense/detail/expenseDetail';
import { formatExpenseMemberName } from '@/features/expense/detail/expenseDetailDisplay';
import { useDeleteExpenseMutation } from '@/features/expense/detail/hooks/useDeleteExpenseMutation';
import {
  EXPENSE_DETAIL_STALE_TIME,
  useExpenseQuery,
} from '@/features/expense/detail/hooks/useExpenseQuery';
import { getEditLockErrorMessage } from '@/features/expense/edit/editLock';
import type { ExpenseDetail } from '@/features/expense/expenseSchema';
import {
  canDeleteExpense,
  canEditExpense,
} from '@/features/expense/expensePermission';
import { acquireExpenseEditLock } from '@/features/expense/services/expenseApi';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
import type { TripSettingsExit } from '@/features/trip/settings/tripSettings';
import type { TripDetail } from '@/features/trip/tripDetailSchema';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { GradientBackground } from '@/shared/ui/GradientBackground';
import { GradientText } from '@/shared/ui/GradientText';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';
import { COLORS } from '@/theme/theme.generated';

const TITLE = '지출 내역';
const FADE_HEIGHT = 40;
const BUTTON_HEIGHT = 56;
const BOTTOM_GAP = 8;
const BOTTOM_BAR_HEIGHT = FADE_HEIGHT + BUTTON_HEIGHT + BOTTOM_GAP;

function leaveExpenseDetail(
  tripId: string | undefined,
  exitTo: TripSettingsExit,
) {
  if (exitTo === 'trips') {
    router.dismissTo('/trips');
    return;
  }
  if (exitTo !== 'back') return;
  if (router.canGoBack()) router.back();
  else if (tripId)
    router.replace({ pathname: '/trips/[tripId]', params: { tripId } });
  else router.replace('/trips');
}

type ExpenseDetailScreenProps = {
  tripId: string | undefined;
  expenseId: string | undefined;
};

export function ExpenseDetailScreen({
  tripId,
  expenseId,
}: ExpenseDetailScreenProps) {
  const expenseQuery = useExpenseQuery(tripId, expenseId, {
    staleTime: EXPENSE_DETAIL_STALE_TIME,
  });
  const tripQuery = useTripQuery(tripId);
  const expense = expenseQuery.data;
  const trip = tripQuery.data;
  const notice = getExpenseDetailNotice({
    tripId,
    expenseId,
    expenseError: expenseQuery.isError ? expenseQuery.error : null,
    tripError: tripQuery.isError ? tripQuery.error : null,
  });

  const isSkeletonVisible = useSkeletonVisible(!notice && !(expense && trip));

  function handlePressBack() {
    leaveExpenseDetail(tripId, 'back');
  }

  if (expense && trip && !notice && !isSkeletonVisible)
    return (
      <ExpenseDetailContent
        expense={expense}
        trip={trip}
        onPressBack={handlePressBack}
      />
    );

  return (
    <ExpenseDetailPlaceholder
      tripId={tripId}
      notice={notice}
      isSkeletonVisible={isSkeletonVisible}
      onPressBack={handlePressBack}
    />
  );
}

type ExpenseDetailPlaceholderProps = {
  tripId: string | undefined;
  notice: ExpenseDetailNotice | null;
  isSkeletonVisible: boolean;
  onPressBack: () => void;
};

function ExpenseDetailPlaceholder({
  tripId,
  notice,
  isSkeletonVisible,
  onPressBack,
}: ExpenseDetailPlaceholderProps) {
  function handlePressBack() {
    onPressBack();
  }

  function handleDismissNotice() {
    if (notice) leaveExpenseDetail(tripId, notice.exitTo);
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader title={TITLE} onPressBack={handlePressBack} />
      {notice ? (
        <Toast message={notice.message} onDismiss={handleDismissNotice} />
      ) : isSkeletonVisible ? (
        <ExpenseDetailSkeleton />
      ) : null}
    </SafeAreaView>
  );
}

type ExpenseDetailContentProps = {
  expense: ExpenseDetail;
  trip: TripDetail;
  onPressBack: () => void;
};

function ExpenseDetailContent({
  expense,
  trip,
  onPressBack,
}: ExpenseDetailContentProps) {
  const insets = useSafeAreaInsets();
  const currentMemberId = useCurrentMemberId(trip);
  const isEditable = canEditExpense(expense, trip, currentMemberId);
  const isDeletable = canDeleteExpense(expense, trip, currentMemberId);
  const isAcquiringRef = useRef(false);
  const [isAcquiring, setIsAcquiring] = useState(false);
  const [isDeleteDialogVisible, setIsDeleteDialogVisible] = useState(false);
  const deleteMutation = useDeleteExpenseMutation(
    expense.tripId,
    expense.expenseId,
  );
  const [toastSequence, setToastSequence] = useState(0);
  const [toastMessage, setToastMessage] = useState('');

  function handlePressBack() {
    onPressBack();
  }

  function handleDismissToast() {
    setToastSequence(0);
  }

  function showToast(message: string) {
    setToastMessage(message);
    setToastSequence((current) => current + 1);
  }

  function handlePressDelete() {
    setIsDeleteDialogVisible(true);
  }

  function handleCancelDelete() {
    setIsDeleteDialogVisible(false);
  }

  async function handleConfirmDelete() {
    const outcome = await deleteMutation.remove();
    if (!outcome) return;
    setIsDeleteDialogVisible(false);
    if (!outcome.isDeleted) {
      showToast(outcome.message);
      return;
    }
    const destination = {
      pathname: '/trips/[tripId]' as const,
      params: { tripId: expense.tripId, expenseDeleted: '1' },
    };
    if (router.canDismiss()) router.dismissTo(destination);
    else router.replace(destination);
    deleteMutation.removeDeletedExpense();
  }

  // 수정 중·정산 중 여부는 미리 막지 않고, 잠금을 얻으려다 409가 오면 안내한다.
  async function handlePressEdit() {
    if (isAcquiringRef.current) return;
    isAcquiringRef.current = true;
    setIsAcquiring(true);
    try {
      const lock = await acquireExpenseEditLock(
        expense.tripId,
        expense.expenseId,
      );
      router.push({
        pathname: '/trips/[tripId]/expenses/[expenseId]/edit',
        params: {
          tripId: expense.tripId,
          expenseId: expense.expenseId,
          lockToken: lock.lockToken,
        },
      });
    } catch (cause) {
      showToast(getEditLockErrorMessage(cause));
    } finally {
      isAcquiringRef.current = false;
      setIsAcquiring(false);
    }
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader title={TITLE} onPressBack={handlePressBack} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-24 pt-14"
        contentContainerStyle={{
          paddingBottom: insets.bottom + (isDeletable ? BOTTOM_BAR_HEIGHT : 24),
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between gap-12">
          <Text
            numberOfLines={1}
            className="text-caption-1 text-strong shrink font-semibold"
          >
            {expense.name}
          </Text>
          <Text className="text-caption-1 text-secondary font-semibold">
            {expense.paidDate.replaceAll('-', '.')}
          </Text>
        </View>
        <View className="mt-2">
          <GradientText
            text={formatExpenseAmount(expense.amount, expense.currency)}
            size="heading-1"
            family="suit-semibold"
            className="text-heading-1 font-semibold"
            startColor={COLORS['gray-8']}
            endColor={COLORS['teal-gradient-end']}
          />
        </View>
        <View className="mt-12">
          <ExpenseDetailInfoCard
            expense={expense}
            payerName={formatExpenseMemberName(
              trip.participants,
              expense.payerTripMemberId,
              currentMemberId,
            )}
          />
        </View>
        {expense.splitType === 'BY_ITEM' ? (
          <View className="mt-16">
            <ExpenseItemList
              expense={expense}
              participants={trip.participants}
              currentMemberId={currentMemberId}
            />
          </View>
        ) : null}
        <View className="mt-16">
          <ExpenseShareList
            expense={expense}
            participants={trip.participants}
            currentMemberId={currentMemberId}
          />
        </View>
      </ScrollView>
      {isDeletable ? (
        <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0">
          <View pointerEvents="none" style={{ height: FADE_HEIGHT }}>
            <GradientBackground
              startColor={COLORS.white}
              startOpacity={0}
              endColor={COLORS.white}
            />
          </View>
          <View
            className="flex-row gap-12 bg-white px-24"
            style={{ paddingBottom: insets.bottom + BOTTOM_GAP }}
          >
            <View className="flex-1">
              <Button
                label="삭제하기"
                variant="light"
                onPress={handlePressDelete}
              />
            </View>
            {isEditable ? (
              <View className="flex-1">
                <Button
                  label={isAcquiring ? '확인 중...' : '수정하기'}
                  isDisabled={isAcquiring}
                  onPress={() => void handlePressEdit()}
                />
              </View>
            ) : null}
          </View>
        </View>
      ) : null}
      <ConfirmDialog
        visible={isDeleteDialogVisible}
        title="지출 내역을 삭제할까요?"
        description={'모든 정보가 영구적으로 삭제되며\n복원할 수 없습니다.'}
        cancelLabel="취소"
        confirmLabel="삭제하기"
        onCancel={handleCancelDelete}
        onConfirm={() => void handleConfirmDelete()}
        isConfirming={deleteMutation.isDeleting}
      />
      {toastSequence > 0 ? (
        <Toast
          key={toastSequence}
          message={toastMessage}
          onDismiss={handleDismissToast}
        />
      ) : null}
    </SafeAreaView>
  );
}
