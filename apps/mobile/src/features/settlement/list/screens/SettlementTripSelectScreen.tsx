import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NotificationLogoHeader } from '@/features/notification/components/NotificationLogoHeader';
import { usePrefetchTrip } from '@/features/trip/hooks/usePrefetchTrip';
import { TripListItem } from '@/features/trip/list/components/TripListItem';
import { TripListItemSkeleton } from '@/features/trip/list/components/TripListItemSkeleton';
import { useTripListQuery } from '@/features/trip/list/hooks/useTripListQuery';
import { getTodayIsoDate } from '@/features/trip/list/tripListDisplay';
import type { TripListItem as TripListItemData } from '@/features/trip/list/tripListSchema';
import { useRefetchOnScreenFocus } from '@/shared/hooks/useRefetchOnScreenFocus';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { Text } from '@/shared/ui/Text';

const SKELETON_KEYS = ['first', 'second', 'third'] as const;

export function SettlementTripSelectScreen() {
  const [today] = useState(getTodayIsoDate);
  const [isManualRefresh, setIsManualRefresh] = useState(false);
  const tripListQuery = useTripListQuery(today);
  const prefetchTrip = usePrefetchTrip();
  const isSkeletonVisible = useSkeletonVisible(tripListQuery.isPending);
  useRefetchOnScreenFocus(tripListQuery.refetch);
  const trips = useMemo(
    () =>
      (tripListQuery.data?.pages.flatMap((page) => page.data) ?? []).filter(
        (trip) => trip.scheduleStatus !== 'INVITING',
      ),
    [tripListQuery.data],
  );

  function handlePressInTrip(trip: TripListItemData) {
    prefetchTrip(trip.tripId);
  }

  function handlePressTrip(trip: TripListItemData) {
    router.push({
      pathname: '/settlements/[tripId]',
      params: { tripId: trip.tripId },
    });
  }

  function handleRefresh() {
    setIsManualRefresh(true);
    void tripListQuery.refetch().finally(() => setIsManualRefresh(false));
  }

  function handleEndReached() {
    if (tripListQuery.hasNextPage && !tripListQuery.isFetching) {
      void tripListQuery.fetchNextPage();
    }
  }

  function handleRetry() {
    void tripListQuery.refetch();
  }

  function renderItem({ item }: { item: TripListItemData }) {
    return (
      <TripListItem
        trip={item}
        today={today}
        onPressIn={handlePressInTrip}
        onPress={handlePressTrip}
        isSpentAmountVisible={false}
      />
    );
  }

  function renderEmpty() {
    if (tripListQuery.isPending || isSkeletonVisible) {
      return isSkeletonVisible ? (
        <View className="gap-2">
          {SKELETON_KEYS.map((key) => (
            <TripListItemSkeleton key={key} />
          ))}
        </View>
      ) : null;
    }
    if (!tripListQuery.data) {
      return (
        <View className="flex-1 items-center justify-center gap-12 py-40">
          <Text className="text-label-1 text-primary text-center font-medium">
            여행 목록을 불러오지 못했어요.
          </Text>
          <Button
            label="다시 시도"
            variant="inline"
            onPress={handleRetry}
            className="self-center"
          />
        </View>
      );
    }
    return null;
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <NotificationLogoHeader />
      <View className="flex-1">
        <FlatList
          data={isSkeletonVisible ? [] : trips}
          keyExtractor={(trip) => trip.tripId}
          renderItem={renderItem}
          ListHeaderComponent={
            <Text
              accessibilityRole="header"
              className={`text-title-3 text-strong mb-30 font-bold ${
                tripListQuery.data && trips.length === 0 ? 'pl-10' : ''
              }`}
            >
              {'정산목록을 확인할 여행을\n선택해주세요.'}
            </Text>
          }
          ListEmptyComponent={renderEmpty()}
          ListFooterComponent={
            tripListQuery.isFetchingNextPage ? <TripListItemSkeleton /> : null
          }
          ItemSeparatorComponent={Separator}
          contentContainerClassName="grow px-24 pb-24 pt-30"
          onEndReached={handleEndReached}
          refreshControl={
            <RefreshControl
              refreshing={isManualRefresh}
              onRefresh={handleRefresh}
            />
          }
          showsVerticalScrollIndicator={false}
        />
        {tripListQuery.data &&
        !isSkeletonVisible &&
        !tripListQuery.isFetchingNextPage &&
        trips.length === 0 ? (
          <View
            pointerEvents="none"
            className="absolute inset-0 items-center justify-center pt-48"
          >
            <Text className="text-body-1 text-strong text-center font-semibold">
              아직 진행한 정산이 없어요.
            </Text>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

function Separator() {
  return <View className="h-2" />;
}
