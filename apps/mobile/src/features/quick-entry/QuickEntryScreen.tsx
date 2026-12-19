import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ReceiptConsentDialog } from '@/features/expense/receipt/components/ReceiptConsentDialog';
import { useReceiptConsentGate } from '@/features/expense/receipt/hooks/useReceiptConsentGate';
import {
  RECEIPT_RECOGNITION_FAILURE_MESSAGE,
  useReceiptRecognition,
  type ReceiptRecognitionRequest,
} from '@/features/expense/receipt/hooks/useReceiptRecognition';
import { useReceiptScan } from '@/features/expense/receipt/hooks/useReceiptScan';
import { NotificationLogoHeader } from '@/features/notification/components/NotificationLogoHeader';
import { useTripListQuery } from '@/features/trip/list/hooks/useTripListQuery';
import {
  formatTripDateRange,
  getTodayIsoDate,
} from '@/features/trip/list/tripListDisplay';
import type { TripListItem } from '@/features/trip/list/tripListSchema';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { CameraPermissionDialog } from '@/shared/ui/CameraPermissionDialog';
import { GradientText } from '@/shared/ui/GradientText';
import { ImageSourceDialog } from '@/shared/ui/ImageSourceDialog';
import { Skeleton } from '@/shared/ui/Skeleton';
import { AddIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';
import { COLORS } from '@/theme/theme.generated';

export function QuickEntryScreen() {
  const [today] = useState(getTodayIsoDate);
  const [selectedTripId, setSelectedTripId] = useState<string>();
  const [toast, setToast] = useState('');
  const [toastSequence, setToastSequence] = useState(0);
  const tripQuery = useTripListQuery(today);
  const isSkeletonVisible = useSkeletonVisible(tripQuery.isPending);
  const trips = useMemo(
    () =>
      tripQuery.data?.pages
        .flatMap((page) => page.data)
        .filter((trip) => trip.status === 'CONFIRMED') ?? [],
    [tripQuery.data],
  );

  function showToast(message: string) {
    setToast(message);
    setToastSequence((value) => value + 1);
  }

  const receiptConsent = useReceiptConsentGate(showToast);
  const recognition = useReceiptRecognition(
    selectedTripId,
    undefined,
    (result) => {
      if (!selectedTripId) return;
      router.push({
        pathname: '/trips/[tripId]/expenses/new',
        params: {
          tripId: selectedTripId,
          receiptResult: JSON.stringify(result),
        },
      });
    },
    handleRecognitionError,
    handleReceiptConsentRequired,
  );
  const scan = useReceiptScan(
    (image) => recognition.recognize({ image, mode: 'auto' }),
    showToast,
  );

  function handleReceiptConsentError(message: string) {
    showToast(message);
  }

  function handleReceiptConsentRequired(
    request: ReceiptRecognitionRequest,
  ): void {
    receiptConsent.handleConsentRequired(() => {
      recognition.recognize(request);
    });
  }

  function handleRecognitionError() {
    scan.handleOpen();
    showToast(RECEIPT_RECOGNITION_FAILURE_MESSAGE);
  }

  const {
    hasNextPage,
    isFetching,
    isShowingPreviousData,
    isFetchNextPageError,
    fetchNextPage,
  } = tripQuery;
  useEffect(() => {
    if (
      trips.length === 0 &&
      hasNextPage &&
      !isFetching &&
      !isShowingPreviousData &&
      !isFetchNextPageError
    ) {
      void fetchNextPage();
    }
  }, [
    trips.length,
    hasNextPage,
    isFetching,
    isShowingPreviousData,
    isFetchNextPageError,
    fetchNextPage,
  ]);

  function handleSelectTrip(trip: TripListItem) {
    if (scan.isPicking || recognition.isPending) return;
    setSelectedTripId(trip.tripId);
    void receiptConsent.requestScan(scan.handleOpen);
  }

  function handleEndReached() {
    if (
      tripQuery.hasNextPage &&
      !tripQuery.isFetching &&
      !tripQuery.isShowingPreviousData
    ) {
      void tripQuery.fetchNextPage();
    }
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <NotificationLogoHeader />
      <View className="pt-30 flex-1 px-24">
        <GradientText
          text="어디에 지출을 추가할까요?"
          size="heading-1"
          family="suit-semibold"
          className="text-heading-1 font-semibold"
          startColor={COLORS['gray-8']}
          endColor={COLORS['teal-gradient-end']}
          accessibilityRole="header"
        />
        {tripQuery.isPending || isSkeletonVisible ? (
          isSkeletonVisible ? (
            <QuickEntryTripListSkeleton />
          ) : null
        ) : tripQuery.isError && trips.length === 0 ? (
          <View className="flex-1 items-center justify-center gap-16">
            <Text className="text-secondary text-body-2">
              여행 목록을 불러오지 못했어요.
            </Text>
            <Button
              label="다시 시도"
              variant="light"
              onPress={() => void tripQuery.refetch()}
            />
          </View>
        ) : (
          <FlatList
            className="mt-24"
            data={trips}
            keyExtractor={(trip) => trip.tripId}
            onEndReached={handleEndReached}
            ListEmptyComponent={
              tripQuery.isFetchingNextPage ? <ActivityIndicator /> : null
            }
            ListFooterComponent={
              trips.length > 0 && tripQuery.isFetchingNextPage ? (
                <ActivityIndicator />
              ) : null
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.name + ' 지출 추가'}
                onPress={() => handleSelectTrip(item)}
                className="border-gray-3 h-[72px] flex-row items-center justify-between border-b px-6"
              >
                <View className="flex-1">
                  <Text
                    numberOfLines={1}
                    className="text-primary text-body-2 font-medium"
                  >
                    {item.name}
                  </Text>
                  <Text className="text-muted text-caption-2">
                    {formatTripDateRange(item.startDate, item.endDate)}
                  </Text>
                </View>
                <AddIcon color={COLORS['gray-5']} />
              </Pressable>
            )}
          />
        )}
        {!tripQuery.isPending &&
        !isSkeletonVisible &&
        !tripQuery.isError &&
        !tripQuery.isFetchingNextPage &&
        trips.length === 0 ? (
          <View
            pointerEvents="none"
            className="absolute inset-0 items-center justify-center pt-48"
          >
            <Text className="text-body-1 text-strong text-center font-semibold">
              {
                '아직 여행방이 없어요.\n하단 ‘여행 관리 > 첫 여행방 만들기’에서\n여행방을 추가해주세요.'
              }
            </Text>
          </View>
        ) : null}
      </View>
      <ImageSourceDialog
        {...scan.scanDialog}
        onClose={() => {
          scan.scanDialog.onClose();
          setToastSequence(0);
        }}
        overlay={
          scan.scanDialog.visible && toastSequence > 0 ? (
            <Toast
              key={toastSequence}
              message={toast}
              onDismiss={() => setToastSequence(0)}
            />
          ) : null
        }
      />
      <CameraPermissionDialog {...scan.permissionDialog} />
      <ReceiptConsentDialog
        {...receiptConsent.consentDialog}
        onError={handleReceiptConsentError}
      />
      {recognition.isPending ? (
        <View
          accessibilityViewIsModal
          accessibilityLiveRegion="polite"
          className="absolute inset-0 items-center justify-center gap-12 bg-black/60"
        >
          <ActivityIndicator color={COLORS.white} />
          <Text className="text-body-2 font-medium text-white">
            영수증을 읽고 있어요
          </Text>
        </View>
      ) : null}
      {!scan.scanDialog.visible && toastSequence > 0 ? (
        <Toast
          key={toastSequence}
          message={toast}
          onDismiss={() => setToastSequence(0)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const SKELETON_ROW_KEYS = ['row-1', 'row-2', 'row-3', 'row-4'] as const;

// 여행 목록을 처음 불러오는 동안: 여행명·기간과 추가 아이콘이 있는 72px 행 자리
function QuickEntryTripListSkeleton() {
  return (
    <View
      accessibilityLabel="여행 목록을 불러오는 중"
      accessibilityRole="progressbar"
      className="mt-24"
    >
      {SKELETON_ROW_KEYS.map((key) => (
        <View
          key={key}
          className="border-gray-3 h-[72px] flex-row items-center justify-between border-b px-6"
        >
          <View className="flex-1">
            <Skeleton className="rounded-6 my-[4px] h-[14px] w-[140px]" />
            <Skeleton className="rounded-6 my-[2px] h-[10px] w-[110px]" />
          </View>
          <Skeleton className="rounded-6 h-24 w-24" />
        </View>
      ))}
    </View>
  );
}
