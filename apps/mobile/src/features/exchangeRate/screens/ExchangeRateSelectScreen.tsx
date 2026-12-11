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
import type {
  ExchangeRateCurrency,
  PersonalRate,
} from '@/features/exchangeRate/exchangeRateSchema';
import { useExchangeRatesQuery } from '@/features/exchangeRate/hooks/useExchangeRatesQuery';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';

type ExchangeRateSelectScreenProps = {
  tripId: string;
  currency: ExchangeRateCurrency;
  onBack: () => void;
  onSelect: (record: PersonalRate) => void;
};

export function ExchangeRateSelectScreen({
  tripId,
  currency,
  onBack,
  onSelect,
}: ExchangeRateSelectScreenProps) {
  const insets = useSafeAreaInsets();
  const { data: trip } = useTripQuery(tripId);
  const exchangeRatesQuery = useExchangeRatesQuery(tripId, { currency });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const records = useMemo(
    () => exchangeRatesQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [exchangeRatesQuery.data],
  );
  const selectedRecord = records.find(
    (record) => record.exchangeRateId === selectedIds[0],
  );

  function handlePressBack() {
    onBack();
  }

  function handlePressCreate() {
    router.push({
      pathname: '/my/exchange-rate/[tripId]/new',
      params: { tripId, currency },
    });
  }

  function handlePressRetry() {
    void exchangeRatesQuery.refetch();
  }

  function handlePressSelect() {
    if (selectedRecord) onSelect(selectedRecord);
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
    if (isEmpty) return <ExchangeRateEmptyState heading={heading} />;
    if (exchangeRatesQuery.isError && records.length === 0) {
      return (
        <View className="flex-1 px-20">
          {heading}
          <View className="flex-1 items-center justify-center gap-16">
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
        </View>
      );
    }
    return (
      <ExchangeRateList
        mode="select"
        records={records}
        selectedIds={selectedIds}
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
      <NavigationHeader title="내 여행방 환율" onPressBack={handlePressBack} />
      {renderBody()}
      <View
        className="px-24 pt-8"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        {isEmpty ? (
          <>
            <ExchangeRateTooltip />
            <Button label="첫 환율 등록하기" onPress={handlePressCreate} />
          </>
        ) : (
          <Button
            label="선택하기"
            variant={selectedRecord ? 'primary' : 'secondary'}
            isDisabled={!selectedRecord}
            onPress={handlePressSelect}
          />
        )}
      </View>
    </SafeAreaView>
  );
}
