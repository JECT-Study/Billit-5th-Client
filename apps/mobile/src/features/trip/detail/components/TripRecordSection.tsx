import { useEffect, useReducer, useRef, useState } from 'react';
import { View } from 'react-native';

import { ExpenseList, useExpensesQuery } from '@/features/expense';
import { ExpenseListSkeleton } from '@/features/expense/list/components/ExpenseListSkeleton';
import { ExpenseRowSkeleton } from '@/features/expense/list/components/ExpenseRowSkeleton';
import { useExpenseDatesQuery } from '@/features/expense/list/hooks/useExpenseDatesQuery';
import { TripExpenseFilterBar } from '@/features/trip/detail/components/TripExpenseFilterBar';
import {
  TripRecordTabs,
  type TripRecordTab,
} from '@/features/trip/detail/components/TripRecordTabs';
import { SettlementFilterChips } from '@/features/settlement/components/SettlementFilterChips';
import { TripSettlementList } from '@/features/settlement/list/components/TripSettlementList';
import type { SettlementStatus } from '@/features/settlement/settlementSchema';
import type { TripRecordInitialState } from '@/features/trip/detail/tripRecordParams';
import type { TripDetail } from '@/features/trip/tripDetailSchema';
import {
  ALL_EXPENSE_FILTER,
  toExpenseDateQuery,
  tripExpenseFilterReducer,
} from '@/features/trip/detail/tripExpenseFilter';
import { useRefetchOnScreenFocus } from '@/shared/hooks/useRefetchOnScreenFocus';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { Text } from '@/shared/ui/Text';

const EMPTY_MESSAGES: Record<TripRecordTab, string> = {
  EXPENSE: '아직 지출 내용이 없어요.\n첫 지출을 추가해보세요!',
  SETTLEMENT: '아직 정산 내용이 없어요.\n지출을 선택해 정산해보세요!',
};

const EXPENSE_LOAD_FAILED_MESSAGE = '지출 내역을 불러오지 못했어요.';

type TripRecordSectionProps = {
  trip: Pick<TripDetail, 'tripId' | 'startDate' | 'endDate'>;
  // 바깥 ScrollView가 끝에 닿을 때마다 1씩 늘어난다.
  scrollEndCount: number;
  initialState: TripRecordInitialState;
};

export function TripRecordSection({
  trip,
  scrollEndCount,
  initialState,
}: TripRecordSectionProps) {
  const [tab, setTab] = useState<TripRecordTab>(initialState.tab);
  const [expenseFilter, dispatchExpenseFilter] = useReducer(
    tripExpenseFilterReducer,
    ALL_EXPENSE_FILTER,
  );
  const [settlementStatus, setSettlementStatus] = useState<
    SettlementStatus | undefined
  >(initialState.settlementStatus);
  const expensesQuery = useExpensesQuery(
    trip.tripId,
    toExpenseDateQuery(expenseFilter),
  );
  const expenseDatesQuery = useExpenseDatesQuery(trip.tripId);
  const isExpenseSkeletonVisible = useSkeletonVisible(expensesQuery.isPending);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = expensesQuery;
  useRefetchOnScreenFocus(expensesQuery.refetch);
  useRefetchOnScreenFocus(expenseDatesQuery.refetch);
  const loadNextPageRef = useRef(() => {});

  useEffect(() => {
    loadNextPageRef.current = () => {
      if (tab === 'EXPENSE' && hasNextPage && !isFetchingNextPage)
        void fetchNextPage();
    };
  });

  useEffect(() => {
    if (scrollEndCount > 0) loadNextPageRef.current();
  }, [scrollEndCount]);

  function handleChangeTab(nextTab: TripRecordTab) {
    setTab(nextTab);
  }

  function handleChangeSettlementStatus(status: SettlementStatus | undefined) {
    setSettlementStatus(status);
  }

  function handleSelectAllDates() {
    dispatchExpenseFilter({ type: 'SELECT_ALL' });
  }

  function handleSelectDate(date: string) {
    dispatchExpenseFilter({ type: 'SELECT_DATE', date });
  }

  function handleSelectRange(fromDate: string, toDate: string) {
    dispatchExpenseFilter({ type: 'SELECT_RANGE', fromDate, toDate });
  }

  function handleClearRange() {
    dispatchExpenseFilter({ type: 'CLEAR_RANGE' });
  }

  function handleRetryExpenses() {
    void expensesQuery.refetch();
  }

  function handleRetryNextPage() {
    void fetchNextPage();
  }

  function renderExpenses() {
    const expenses = expensesQuery.data;
    if (expensesQuery.isPending || isExpenseSkeletonVisible) {
      return isExpenseSkeletonVisible ? (
        <View className="mt-12">
          <ExpenseListSkeleton />
        </View>
      ) : null;
    }
    if (!expenses) {
      return (
        <View className="flex-1 items-center justify-center gap-12 py-40">
          <Text className="text-label-1 text-primary text-center font-medium">
            {EXPENSE_LOAD_FAILED_MESSAGE}
          </Text>
          <Button
            label="다시 시도"
            variant="inline"
            onPress={handleRetryExpenses}
            className="self-center"
          />
        </View>
      );
    }
    if (expenses.length === 0) return renderEmpty();
    return (
      <View className="mt-12 gap-12">
        <ExpenseList tripId={trip.tripId} expenses={expenses} />
        {isFetchingNextPage ? <ExpenseRowSkeleton /> : null}
        {expensesQuery.isFetchNextPageError ? (
          <Button
            label="다시 시도"
            variant="inline"
            onPress={handleRetryNextPage}
            className="self-center"
          />
        ) : null}
      </View>
    );
  }

  function renderEmpty() {
    return (
      <View className="flex-1 items-center justify-center py-40">
        <Text className="text-label-1 text-primary text-center font-medium">
          {EMPTY_MESSAGES[tab]}
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <TripRecordTabs value={tab} onChange={handleChangeTab} />
      <View className="mt-18 z-10 h-[46px]">
        {tab === 'EXPENSE' ? (
          <TripExpenseFilterBar
            filter={expenseFilter}
            startDate={trip.startDate}
            endDate={trip.endDate}
            expenseDates={expenseDatesQuery.data ?? []}
            areExpenseDatesLoading={!expenseDatesQuery.data}
            onSelectAll={handleSelectAllDates}
            onSelectDate={handleSelectDate}
            onSelectRange={handleSelectRange}
            onClearRange={handleClearRange}
          />
        ) : (
          <SettlementFilterChips
            value={settlementStatus}
            onChange={handleChangeSettlementStatus}
          />
        )}
      </View>
      {tab === 'EXPENSE' &&
      expenseDatesQuery.isError &&
      !expenseDatesQuery.data ? (
        <Button
          label="날짜 불러오기 다시 시도"
          variant="inline"
          onPress={() => void expenseDatesQuery.refetch()}
          className="mt-12"
        />
      ) : null}
      {tab === 'EXPENSE' ? (
        renderExpenses()
      ) : (
        <TripSettlementList
          tripId={trip.tripId}
          status={settlementStatus}
          emptyMessage={EMPTY_MESSAGES.SETTLEMENT}
          scrollEndCount={scrollEndCount}
        />
      )}
    </View>
  );
}
