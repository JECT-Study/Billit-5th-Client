import { router, Stack } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAllExpensesQuery } from '@/features/expense/list/hooks/useExpenseDatesQuery';
import type { ExpenseSummary } from '@/features/expense/expenseSchema';
import { SettlementExpenseListSkeleton } from '@/features/settlement/components/SettlementExpenseListSkeleton';
import { SettlementSelectionView } from '@/features/settlement/components/SettlementSelectionView';
import { useSettlementSelection } from '@/features/settlement/hooks/useSettlementSelection';
import { useSettlementStarter } from '@/features/settlement/flow/SettlementFlowLayout';
import { useSettlementFlow } from '@/features/settlement/flow/SettlementPreparationFlow';
import {
  cancelPreparation,
  startPreparation,
} from '@/features/settlement/services/settlementApi';
import { savePreparation } from '@/features/settlement/services/settlementPreparationStorage';
import { trackSettlementStart } from '@/features/settlement/settlementTracking';
import {
  checkSettlementExpense,
  findUnavailableExpenses,
  getSelectableSettlementExpenses,
  isSettlementExpenseVisible,
  MAX_SETTLEMENT_EXPENSES,
} from '@/features/settlement/settlementSelection';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
import type { TripDetail } from '@/features/trip/tripDetailSchema';
import { canStartSettlement } from '@/features/trip/tripPermission';
import { parseApiError } from '@/lib/apiError';
import { reportError } from '@/lib/sentry';
import { Button } from '@/shared/ui/Button';
import { useRefetchOnScreenFocus } from '@/shared/hooks/useRefetchOnScreenFocus';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';

function handleGoBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/trips');
}

export function SettlementSelectionScreen({ tripId }: { tripId?: string }) {
  const tripQuery = useTripQuery(tripId);
  const isLoading = Boolean(tripId) && tripQuery.isPending;
  const isSkeletonVisible = useSkeletonVisible(isLoading);
  if (
    tripQuery.data &&
    canStartSettlement(tripQuery.data) &&
    !isSkeletonVisible
  )
    return <SettlementSelectionContent trip={tripQuery.data} />;

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader title="정산하기" onPressBack={handleGoBack} />
      {isLoading || isSkeletonVisible ? (
        <View className="flex-1">
          {isSkeletonVisible ? <SettlementExpenseListSkeleton /> : null}
        </View>
      ) : (
        <View className="flex-1 items-center justify-center gap-12">
          <Text>여행 정보를 확인할 수 없어요.</Text>
          <Button
            label="다시 시도"
            variant="inline"
            onPress={() => void tripQuery.refetch()}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

function SettlementSelectionContent({ trip }: { trip: TripDetail }) {
  const starter = useSettlementStarter();
  const flow = useSettlementFlow();
  const tripQuery = useTripQuery(trip.tripId);
  const expensesQuery = useAllExpensesQuery(trip.tripId);
  useRefetchOnScreenFocus(expensesQuery.refetch);
  const isSkeletonVisible = useSkeletonVisible(expensesQuery.isPending);
  const ownPreparationId = starter.visiblePreparationId;
  const expenses = useMemo(
    () =>
      (expensesQuery.data ?? []).filter((expense) =>
        isSettlementExpenseVisible(expense, ownPreparationId),
      ),
    [expensesQuery.data, ownPreparationId],
  );
  const selection = useSettlementSelection(
    expenses,
    starter.initialExpenseIds,
    ownPreparationId,
  );
  // 목록을 다시 받는 동안 바뀐 필터와 선택을 확인하는 데 쓴다.
  const selectionRef = useRef(selection);
  useEffect(() => {
    selectionRef.current = selection;
  });
  const [toast, setToast] = useState<string | null>(null);
  const [isStarting, setStarting] = useState(false);
  const startingRef = useRef(false);
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => startingRef.current,
    );
    return () => subscription.remove();
  }, []);
  const lockCheckingRef = useRef(false);
  const selectable = getSelectableSettlementExpenses(
    expenses,
    selection.filter,
    ownPreparationId,
  );
  const isAllSelected =
    selectable.length > 0 &&
    selectable.every((expense) => selection.selected.has(expense.expenseId));

  async function refetchExpenses() {
    const { data, isError } = await expensesQuery.refetch();
    if (data && !isError) return data;
    setToast('지출 내역을 불러오지 못했어요. 다시 시도해주세요.');
    return null;
  }

  async function handleLockedExpensePress(expense: ExpenseSummary) {
    if (lockCheckingRef.current) return;
    lockCheckingRef.current = true;
    try {
      const latestExpenses = await refetchExpenses();
      if (!latestExpenses || startingRef.current) return;
      const { filter, selected } = selectionRef.current;
      if (filter !== selection.filter) return;
      const status = checkSettlementExpense(
        latestExpenses,
        expense.expenseId,
        ownPreparationId,
      );
      if (status === 'missing') {
        setToast('변경된 지출 내역이 있어요. 다시 선택해주세요.');
        return;
      }
      if (status === 'locked') {
        setToast('다른 참여자가 수정 중인 지출 내역이에요.');
        return;
      }
      if (
        !selected.has(expense.expenseId) &&
        selected.size >= MAX_SETTLEMENT_EXPENSES
      ) {
        setToast('지출 내역은 최대 512건까지 선택할 수 있어요.');
        return;
      }
      selection.select(expense.expenseId);
    } finally {
      lockCheckingRef.current = false;
    }
  }

  function handleExpensePress(expense: ExpenseSummary) {
    if (expense.isEditLocked) {
      void handleLockedExpensePress(expense);
      return;
    }
    if (
      !selection.selected.has(expense.expenseId) &&
      selection.selected.size >= MAX_SETTLEMENT_EXPENSES
    ) {
      setToast('지출 내역은 최대 512건까지 선택할 수 있어요.');
      return;
    }
    selection.toggle(expense);
  }

  async function handleToggleAll() {
    if (isAllSelected) {
      selection.clear();
      return;
    }
    if (lockCheckingRef.current) return;
    lockCheckingRef.current = true;
    try {
      let candidates = selectable;
      if (selection.filteredExpenses.some((expense) => expense.isEditLocked)) {
        const latestExpenses = await refetchExpenses();
        if (!latestExpenses || startingRef.current) return;
        if (selectionRef.current.filter !== selection.filter) return;
        candidates = getSelectableSettlementExpenses(
          latestExpenses,
          selection.filter,
          ownPreparationId,
        );
      }
      if (candidates.length > MAX_SETTLEMENT_EXPENSES) {
        setToast('지출 내역은 최대 512건까지 선택할 수 있어요.');
        return;
      }
      selection.selectAll(candidates.map(({ expenseId }) => expenseId));
    } finally {
      lockCheckingRef.current = false;
    }
  }

  async function excludeUnavailableExpenses(expenseIds: string[]) {
    const latestExpenses = await refetchExpenses();
    if (!latestExpenses) return;
    const unavailable = findUnavailableExpenses(
      latestExpenses,
      expenseIds,
      ownPreparationId,
    );
    if (unavailable.expenseIds.length === 0) {
      setToast('변경된 지출 내역이 있어요. 다시 시도해주세요.');
      return;
    }
    selection.deselect(unavailable.expenseIds);
    setToast(
      unavailable.hasLocked
        ? '다른 참여자가 수정 중인 지출 내역이 있어\n선택에서 제외했어요.'
        : '변경된 지출 내역이 있어 선택에서 제외했어요.',
    );
  }

  async function handleStart() {
    if (startingRef.current || selection.selected.size === 0) return;
    startingRef.current = true;
    setStarting(true);
    starter.setStarting(true);
    const expenseIds = [...selection.selected];
    try {
      if (!(await flow.release())) return;
      const result = await startPreparation(trip.tripId, { expenseIds });
      const startedAt = Date.now();
      try {
        await savePreparation(trip.tripId, { ...result, startedAt });
      } catch (saveError) {
        reportError(saveError);
        try {
          await cancelPreparation(trip.tripId, result);
        } catch (cancelError) {
          reportError(cancelError);
          // 취소에 실패한 준비는 메모리에 남겨 다음 시도 때 다시 취소한다.
          starter.setPreparation(result);
        }
        setToast('정산 준비 정보를 저장하지 못했어요. 다시 시도해주세요.');
        return;
      }
      trackSettlementStart(expenseIds.length);
      starter.setPreparation(result, startedAt);
      router.push({
        pathname: '/trips/[tripId]/settlements/new/method',
        params: { tripId: trip.tripId },
      });
    } catch (error) {
      reportError(error);
      const apiError = parseApiError(error);
      if (apiError?.code === 'SETTLEMENT_EXPENSE_UNAVAILABLE') {
        await excludeUnavailableExpenses(expenseIds);
        return;
      }
      setToast(
        apiError?.status === 403
          ? '정산을 시작할 권한이 없어요.'
          : apiError?.status === 404
            ? '여행을 찾을 수 없어요.'
            : apiError?.status === null
              ? '정산 준비 결과를 확인하지 못했어요. 잠시 후 다시 시도해주세요.'
              : '정산 준비를 시작하지 못했어요. 잠시 후 다시 시도해주세요.',
      );
      if (apiError?.status === 403 || apiError?.status === 404)
        void tripQuery.refetch();
    } finally {
      startingRef.current = false;
      setStarting(false);
      starter.setStarting(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ gestureEnabled: !isStarting }} />
      <SettlementSelectionView
        startDate={trip.startDate}
        endDate={trip.endDate}
        dates={[...new Set(expenses.map((expense) => expense.paidDate))]}
        filter={selection.filter}
        expenses={selection.filteredExpenses}
        selectedCount={selection.selected.size}
        selectableCount={selectable.length}
        allSelected={isAllSelected}
        loading={expensesQuery.isPending || isSkeletonVisible}
        isSkeletonVisible={isSkeletonVisible}
        error={expensesQuery.isError && !expensesQuery.data}
        isSelected={(expense) => selection.selected.has(expense.expenseId)}
        onExpensePress={handleExpensePress}
        onToggleAll={() => void handleToggleAll()}
        onSelectAllDates={() => selection.changeFilter({ type: 'SELECT_ALL' })}
        onSelectDate={(date) =>
          selection.changeFilter({ type: 'SELECT_DATE', date })
        }
        onSelectRange={(fromDate, toDate) =>
          selection.changeFilter({ type: 'SELECT_RANGE', fromDate, toDate })
        }
        onClearRange={() => selection.changeFilter({ type: 'CLEAR_RANGE' })}
        onRetry={() => void expensesQuery.refetch()}
        onBack={handleGoBack}
        onStart={() => void handleStart()}
        starting={isStarting}
      />
      {toast ? (
        <Toast message={toast} onDismiss={() => setToast(null)} />
      ) : null}
      {starter.message ? (
        <Toast
          message={starter.message}
          onDismiss={() => starter.clearMessage()}
        />
      ) : null}
      {flow.message ? (
        <Toast message={flow.message} onDismiss={() => flow.clearMessage()} />
      ) : null}
    </>
  );
}
