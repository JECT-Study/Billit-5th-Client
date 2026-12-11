import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExchangeRateTripListSkeleton } from '@/features/exchangeRate/components/ExchangeRateTripListSkeleton';
import { usePrefetchExchangeRates } from '@/features/exchangeRate/hooks/usePrefetchExchangeRates';
import { useTripListQuery } from '@/features/trip/list/hooks/useTripListQuery';
import {
  formatTripDateRange,
  getTodayIsoDate,
} from '@/features/trip/list/tripListDisplay';
import type { TripListItem } from '@/features/trip/list/tripListSchema';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { CaretRightSmIcon } from '@/shared/ui/icons';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

function handlePressBack() {
  router.back();
}

function getTripKey(trip: TripListItem) {
  return trip.tripId;
}

type ExchangeRateTripRowProps = {
  trip: TripListItem;
  onPressIn: (tripId: string) => void;
};

function ExchangeRateTripRow({ trip, onPressIn }: ExchangeRateTripRowProps) {
  function handlePressIn() {
    onPressIn(trip.tripId);
  }

  function handlePress() {
    router.push({
      pathname: '/my/exchange-rate/[tripId]',
      params: { tripId: trip.tripId },
    });
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${trip.name} 환율 관리`}
      onPressIn={handlePressIn}
      onPress={handlePress}
      className="border-default pr-18 flex-row items-center justify-between border-b py-12 pl-6"
    >
      <View className="flex-1 pr-12">
        <Text numberOfLines={1} className="text-gray-8 text-body-2 font-medium">
          {trip.name}
        </Text>
        <Text className="text-gray-6 text-caption-2 font-normal">
          {formatTripDateRange(trip.startDate, trip.endDate)}
        </Text>
      </View>
      <CaretRightSmIcon color={COLORS['gray-8']} />
    </Pressable>
  );
}

export function ExchangeRateListScreen() {
  const [today] = useState(getTodayIsoDate);
  const tripListQuery = useTripListQuery(today);
  const trips = useMemo(
    () => tripListQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [tripListQuery.data],
  );
  const isSkeletonVisible = useSkeletonVisible(tripListQuery.isPending);
  const prefetchExchangeRates = usePrefetchExchangeRates();

  function handlePressInTrip(tripId: string) {
    prefetchExchangeRates(tripId);
  }

  function handlePressRetry() {
    void tripListQuery.refetch();
  }

  function handleEndReached() {
    if (
      tripListQuery.hasNextPage &&
      !tripListQuery.isFetching &&
      !tripListQuery.isShowingPreviousData
    ) {
      void tripListQuery.fetchNextPage();
    }
  }

  function renderTrip({ item }: { item: TripListItem }) {
    return <ExchangeRateTripRow trip={item} onPressIn={handlePressInTrip} />;
  }

  function renderBody() {
    if (tripListQuery.isPending || isSkeletonVisible) {
      return (
        <View className="flex-1">
          {isSkeletonVisible ? <ExchangeRateTripListSkeleton /> : null}
        </View>
      );
    }
    if (tripListQuery.isError && trips.length === 0) {
      return (
        <View className="flex-1 items-center justify-center gap-16 px-24">
          <Text className="text-secondary text-body-2 text-center font-medium">
            여행 목록을 불러오지 못했어요.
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
    if (trips.length === 0) {
      return (
        <View className="flex-1 items-center justify-center px-24">
          <Text className="text-secondary text-body-2 text-center font-medium">
            참여 중인 여행이 없어요.
          </Text>
        </View>
      );
    }
    return (
      <FlatList
        data={trips}
        keyExtractor={getTripKey}
        renderItem={renderTrip}
        onEndReached={handleEndReached}
        contentContainerClassName="gap-10 px-24 pb-40"
        ListHeaderComponent={
          <Text className="text-caption-1 text-gray-6 pt-30 font-semibold">
            참여 중인 여행
          </Text>
        }
        ListFooterComponent={
          tripListQuery.isFetchingNextPage ? (
            <ActivityIndicator
              className="py-16"
              color={COLORS['action-primary-background']}
            />
          ) : null
        }
      />
    );
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader title="내 환율 관리" onPressBack={handlePressBack} />
      {renderBody()}
    </SafeAreaView>
  );
}
