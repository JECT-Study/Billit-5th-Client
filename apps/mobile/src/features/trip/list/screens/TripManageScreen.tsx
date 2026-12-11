import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TripManageRow } from '@/features/trip/list/components/TripManageRow';
import { TripRowSkeleton } from '@/features/trip/list/components/TripRowSkeleton';
import { useTripListQuery } from '@/features/trip/list/hooks/useTripListQuery';
import { useTripRemovalDialog } from '@/features/trip/list/hooks/useTripRemovalDialog';
import { getTodayIsoDate } from '@/features/trip/list/tripListDisplay';
import type { TripListItem } from '@/features/trip/list/tripListSchema';
import { TRIP_REMOVAL_DIALOG_CONTENTS } from '@/features/trip/list/tripRemovalDialog';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';
import { COLORS } from '@/theme/theme.generated';

const SKELETON_ROW_KEYS = ['row-1', 'row-2', 'row-3', 'row-4'] as const;

function handlePressBack() {
  router.back();
}

function getTripKey(trip: TripListItem) {
  return trip.tripId;
}

export function TripManageScreen() {
  const [today] = useState(getTodayIsoDate);
  const tripListQuery = useTripListQuery(today);
  const removalDialog = useTripRemovalDialog();
  const trips = useMemo(
    () => tripListQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [tripListQuery.data],
  );
  const dialogContent = removalDialog.dialog
    ? TRIP_REMOVAL_DIALOG_CONTENTS[removalDialog.dialog.type]
    : null;

  function handlePressRemove(trip: TripListItem) {
    void removalDialog.requestRemoval(trip);
  }

  function handleCancelDialog() {
    removalDialog.cancel();
  }

  function handleConfirmDialog() {
    void removalDialog.confirm();
  }

  function handleDismissNotice() {
    removalDialog.dismissNotice();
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

  const isSkeletonVisible = useSkeletonVisible(tripListQuery.isPending);

  function renderTrip({ item }: { item: TripListItem }) {
    return (
      <TripManageRow
        trip={item}
        onPressRemove={handlePressRemove}
        isRemoveDisabled={removalDialog.checkingTripId === item.tripId}
      />
    );
  }

  function renderBody() {
    if (tripListQuery.isPending || isSkeletonVisible) {
      return (
        <View className="flex-1">
          {isSkeletonVisible ? (
            <View
              accessibilityLabel="여행 목록을 불러오는 중"
              accessibilityRole="progressbar"
              className="gap-10 px-24 pt-[50px]"
            >
              {SKELETON_ROW_KEYS.map((key) => (
                <TripRowSkeleton key={key} />
              ))}
            </View>
          ) : null}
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
        contentContainerClassName="gap-10 px-24 pb-40 pt-[50px]"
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
      <NavigationHeader title="여행 목록 관리" onPressBack={handlePressBack} />
      {renderBody()}

      {removalDialog.dialog && dialogContent ? (
        <ConfirmDialog
          visible
          title={dialogContent.title}
          description={dialogContent.description}
          cancelLabel="취소"
          onCancel={handleCancelDialog}
          confirmLabel={dialogContent.confirmLabel}
          onConfirm={handleConfirmDialog}
          isConfirming={removalDialog.isConfirming}
        />
      ) : null}

      {removalDialog.notice ? (
        <Toast
          message={removalDialog.notice.message}
          variant={removalDialog.notice.variant}
          onDismiss={handleDismissNotice}
        />
      ) : null}
    </SafeAreaView>
  );
}
