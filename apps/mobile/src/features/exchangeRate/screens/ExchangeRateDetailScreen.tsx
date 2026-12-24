import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { ExchangeRateEmptyState } from '@/features/exchangeRate/components/ExchangeRateEmptyState';
import { ExchangeRateList } from '@/features/exchangeRate/components/ExchangeRateList';
import { ExchangeRateListSkeleton } from '@/features/exchangeRate/components/ExchangeRateListSkeleton';
import { ExchangeRateTooltip } from '@/features/exchangeRate/components/ExchangeRateTooltip';
import { ExchangeRateTripHeading } from '@/features/exchangeRate/components/ExchangeRateTripHeading';
import {
  deleteExchangeRates,
  useDeleteExchangeRateMutation,
} from '@/features/exchangeRate/hooks/useDeleteExchangeRateMutation';
import {
  EXCHANGE_RATES_STALE_TIME,
  useExchangeRatesQuery,
} from '@/features/exchangeRate/hooks/useExchangeRatesQuery';
import {
  TRIP_DETAIL_STALE_TIME,
  useTripQuery,
} from '@/features/trip/hooks/useTripQuery';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';

type ExchangeRateDetailScreenProps = { tripId: string };

type Notice = { sequence: number; message: string; isError: boolean };

function handlePressBack() {
  router.back();
}

export function ExchangeRateDetailScreen({
  tripId,
}: ExchangeRateDetailScreenProps) {
  const insets = useSafeAreaInsets();
  const { data: trip } = useTripQuery(tripId, {
    staleTime: TRIP_DETAIL_STALE_TIME,
  });
  const exchangeRatesQuery = useExchangeRatesQuery(
    tripId,
    {},
    { staleTime: EXCHANGE_RATES_STALE_TIME },
  );
  const deleteMutation = useDeleteExchangeRateMutation(tripId);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const records = useMemo(
    () => exchangeRatesQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [exchangeRatesQuery.data],
  );
  const visibleSelectedIds = selectedIds.filter((id) =>
    records.some((record) => record.exchangeRateId === id),
  );
  const selectedCount = visibleSelectedIds.length;

  function showNotice(message: string, isError: boolean) {
    setNotice((current) => ({
      sequence: (current?.sequence ?? 0) + 1,
      message,
      isError,
    }));
  }

  function handlePressCreate() {
    router.push({
      pathname: '/my/exchange-rate/[tripId]/new',
      params: { tripId },
    });
  }

  function handlePressDelete() {
    if (selectedCount > 0) setIsDialogOpen(true);
  }

  function handleCancelDelete() {
    setIsDialogOpen(false);
  }

  async function deleteSelected() {
    if (isDeleting) return;
    setIsDeleting(true);
    const failedIds = await deleteExchangeRates(
      visibleSelectedIds,
      deleteMutation.mutateAsync,
    );
    setIsDeleting(false);
    setIsDialogOpen(false);
    setSelectedIds(failedIds);
    if (failedIds.length > 0)
      showNotice('일부 환율을 삭제하지 못했어요. 다시 시도해주세요.', true);
    else showNotice('선택 환율이 삭제되었어요.', false);
  }

  function handleConfirmDelete() {
    void deleteSelected();
  }

  function handleDismissNotice() {
    setNotice(null);
  }

  function handlePressRetry() {
    void exchangeRatesQuery.refetch();
  }

  function handleChangeSelectedIds(ids: string[]) {
    setSelectedIds(ids);
  }

  function handleEndReached() {
    if (exchangeRatesQuery.hasNextPage && !exchangeRatesQuery.isFetching)
      void exchangeRatesQuery.fetchNextPage();
  }

  const heading = trip ? (
    <ExchangeRateTripHeading
      name={trip.name}
      startDate={trip.startDate}
      endDate={trip.endDate}
    />
  ) : undefined;
  const isSkeletonVisible = useSkeletonVisible(exchangeRatesQuery.isPending);
  const isEmpty =
    !isSkeletonVisible && exchangeRatesQuery.isSuccess && records.length === 0;

  function renderBody() {
    if (exchangeRatesQuery.isPending || isSkeletonVisible) {
      return (
        <View className="flex-1">
          {isSkeletonVisible ? (
            <ExchangeRateListSkeleton header={heading} />
          ) : null}
        </View>
      );
    }
    if (exchangeRatesQuery.isError && records.length === 0) {
      return (
        <View className="flex-1 items-center justify-center gap-16 px-24">
          <Text className="text-secondary text-body-2 text-center font-medium">
            환율 목록을 불러오지 못했어요.
          </Text>
          <Button
            label="다시 시도"
            variant="light"
            size="compact"
            onPress={handlePressRetry}
            className="bg-gray-1 self-center px-24"
          />
        </View>
      );
    }
    if (isEmpty) return <ExchangeRateEmptyState heading={heading} />;
    return (
      <ExchangeRateList
        mode="manage"
        records={records}
        selectedIds={visibleSelectedIds}
        onChangeSelectedIds={handleChangeSelectedIds}
        onEndReached={handleEndReached}
        isFetchingNextPage={exchangeRatesQuery.isFetchingNextPage}
        header={heading}
      />
    );
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader
        title="여행방 환율 관리"
        onPressBack={handlePressBack}
      />
      {renderBody()}
      <View
        className="px-24 pt-8"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <ExchangeRateTooltip />
        {isEmpty ? (
          <Button label="첫 환율 등록하기" onPress={handlePressCreate} />
        ) : (
          <View className="flex-row gap-12">
            <Button
              label={
                selectedCount > 0 ? `${selectedCount}개 삭제하기` : '삭제하기'
              }
              variant={selectedCount > 0 ? 'error' : 'light'}
              onPress={handlePressDelete}
              className="flex-1"
            />
            <Button
              label="새 환율 등록하기"
              onPress={handlePressCreate}
              className="flex-1"
            />
          </View>
        )}
      </View>

      <ConfirmDialog
        visible={isDialogOpen}
        title="이 환율을 삭제할까요?"
        description="이 기록을 삭제해도 환율이 사용된 지출 내역은 변경되지 않아요"
        cancelLabel="취소"
        confirmLabel="삭제"
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        isConfirming={isDeleting}
      />

      {notice ? (
        <Toast
          key={notice.sequence}
          message={notice.message}
          variant={notice.isError ? 'standard' : 'compact'}
          onDismiss={handleDismissNotice}
        />
      ) : null}
    </SafeAreaView>
  );
}
