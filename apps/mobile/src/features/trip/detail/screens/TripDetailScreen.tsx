import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { TripDetailBackground } from '@/features/trip/detail/components/TripDetailBackground';
import {
  TRIP_DETAIL_BOTTOM_BAR_HEIGHT,
  TripDetailBottomBar,
} from '@/features/trip/detail/components/TripDetailBottomBar';
import { TripDetailSkeleton } from '@/features/trip/detail/components/TripDetailSkeleton';
import { TripDetailHeading } from '@/features/trip/detail/components/TripDetailHeading';
import { TripRecordSection } from '@/features/trip/detail/components/TripRecordSection';
import { TripShareSummary } from '@/features/trip/detail/components/TripShareSummary';
import { useTripDetailRefresh } from '@/features/trip/detail/hooks/useTripDetailRefresh';
import { useCurrentMemberId } from '@/features/expense/shared/hooks/useCurrentMemberId';
import { usePrefetchTripExpenses } from '@/features/expense/list/hooks/usePrefetchTripExpenses';
import {
  TRIP_DETAIL_STALE_TIME,
  useTripQuery,
} from '@/features/trip/hooks/useTripQuery';
import {
  getTripDetailNotice,
  type TripDetailNotice,
} from '@/features/trip/detail/tripDetail';
import {
  parseTripRecordParams,
  type TripRecordInitialState,
  type TripRecordParams,
} from '@/features/trip/detail/tripRecordParams';
import { isCloseToScrollEnd } from '@/features/trip/detail/tripDetailScroll';
import type { TripDetail } from '@/features/trip/tripDetailSchema';
import {
  canAddExpense,
  canEditTrip,
  canStartSettlement,
} from '@/features/trip/tripPermission';
import type { TripSettingsExit } from '@/features/trip/settings/tripSettings';
import { ReceiptConsentDialog } from '@/features/expense/receipt/components/ReceiptConsentDialog';
import { useReceiptConsentGate } from '@/features/expense/receipt/hooks/useReceiptConsentGate';
import { useReceiptScan } from '@/features/expense/receipt/hooks/useReceiptScan';
import { useRefetchOnScreenFocus } from '@/shared/hooks/useRefetchOnScreenFocus';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { CameraPermissionDialog } from '@/shared/ui/CameraPermissionDialog';
import { SettingFillIcon } from '@/shared/ui/icons';
import { ImageSourceDialog } from '@/shared/ui/ImageSourceDialog';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Toast } from '@/shared/ui/Toast';

const TITLE = '여행방';

function leaveTripDetail(exitTo: TripSettingsExit) {
  if (exitTo === 'trips') {
    router.dismissTo('/trips');
    return;
  }
  if (exitTo !== 'back') return;
  if (router.canGoBack()) router.back();
  else router.replace('/trips');
}

function handlePressBack() {
  leaveTripDetail('back');
}

type TripDetailScreenProps = {
  tripId: string | undefined;
  recordParams?: TripRecordParams;
  resultToastMessage?: string | null;
  onDismissResultToast?: () => void;
};

export function TripDetailScreen({
  tripId,
  recordParams = {},
  resultToastMessage = null,
  onDismissResultToast,
}: TripDetailScreenProps) {
  const tripQuery = useTripQuery(tripId, {
    staleTime: TRIP_DETAIL_STALE_TIME,
  });
  usePrefetchTripExpenses(tripId);
  const trip = tripQuery.data;
  useRefetchOnScreenFocus(tripQuery.refetch, Boolean(tripId));
  const notice = getTripDetailNotice({
    tripId,
    trip,
    error: tripQuery.isError ? tripQuery.error : null,
  });
  const isSkeletonVisible = useSkeletonVisible(!notice && !trip);

  function handleDismissResultToast() {
    onDismissResultToast?.();
  }

  if (trip && !notice && !isSkeletonVisible)
    return (
      <TripDetailContent
        trip={trip}
        initialRecordState={parseTripRecordParams(recordParams)}
        resultToastMessage={resultToastMessage}
        onDismissResultToast={handleDismissResultToast}
      />
    );

  return (
    <TripDetailPlaceholder
      notice={notice}
      isSkeletonVisible={isSkeletonVisible}
    />
  );
}

type TripDetailPlaceholderProps = {
  notice: TripDetailNotice | null;
  isSkeletonVisible: boolean;
};

function TripDetailPlaceholder({
  notice,
  isSkeletonVisible,
}: TripDetailPlaceholderProps) {
  function handleDismissNotice() {
    if (notice) leaveTripDetail(notice.exitTo);
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      className="bg-surface-default flex-1"
    >
      <TripDetailBackground />
      <NavigationHeader title={TITLE} onPressBack={handlePressBack} />
      {notice ? (
        <Toast message={notice.message} onDismiss={handleDismissNotice} />
      ) : isSkeletonVisible ? (
        <TripDetailSkeleton />
      ) : null}
    </SafeAreaView>
  );
}

type TripDetailContentProps = {
  trip: TripDetail;
  initialRecordState: TripRecordInitialState;
  resultToastMessage: string | null;
  onDismissResultToast?: () => void;
};

function TripDetailContent({
  trip,
  initialRecordState,
  resultToastMessage,
  onDismissResultToast,
}: TripDetailContentProps) {
  const insets = useSafeAreaInsets();
  const currentMemberId = useCurrentMemberId(trip);
  const [scanError, setScanError] = useState<string | null>(null);
  const hasBottomBar = canAddExpense(trip);
  const [scrollEndCount, setScrollEndCount] = useState(0);
  const isCloseToEndRef = useRef(false);
  const { isRefreshing, refresh } = useTripDetailRefresh(trip.tripId);

  // 끝 근처로 들어오는 순간에만 세어 스크롤 중 같은 페이지를 여러 번 요청하지 않는다.
  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const isCloseToEnd = isCloseToScrollEnd(event.nativeEvent);
    if (isCloseToEnd && !isCloseToEndRef.current)
      setScrollEndCount((count) => count + 1);
    isCloseToEndRef.current = isCloseToEnd;
  }

  function handleDismissResultToast() {
    onDismissResultToast?.();
  }

  function handleRefresh() {
    refresh();
  }

  function handlePressSettings() {
    router.push({
      pathname: '/trips/[tripId]/settings',
      params: { tripId: trip.tripId },
    });
  }

  function handlePressSettlement() {
    router.push({
      pathname: '/trips/[tripId]/settlements/new',
      params: { tripId: trip.tripId },
    });
  }

  function handlePressManualExpense() {
    router.push({
      pathname: '/trips/[tripId]/expenses/new',
      params: { tripId: trip.tripId },
    });
  }

  const scan = useReceiptScan((image) => {
    router.push({
      pathname: '/trips/[tripId]/expenses/new',
      params: { tripId: trip.tripId, receiptUri: image.uri },
    });
  }, setScanError);
  const receiptConsent = useReceiptConsentGate(setScanError);

  function handleReceiptConsentError(message: string) {
    setScanError(message);
  }

  function handlePressReceiptExpense() {
    void receiptConsent.requestScan(scan.handleOpen);
  }

  const settingsButton = canEditTrip(trip) ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="여행방 설정"
      onPress={handlePressSettings}
      className="h-48 w-48 items-center justify-center"
    >
      <SettingFillIcon />
    </Pressable>
  ) : null;

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <TripDetailBackground />
      <NavigationHeader
        title={TITLE}
        onPressBack={handlePressBack}
        right={settingsButton}
      />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom:
            insets.bottom + (hasBottomBar ? TRIP_DETAIL_BOTTOM_BAR_HEIGHT : 24),
        }}
        contentContainerClassName="px-24 pt-18"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
      >
        <TripDetailHeading trip={trip} />
        <View className="mt-18">
          <TripShareSummary
            participants={trip.participants}
            currentMemberId={currentMemberId}
          />
        </View>
        <View className="mt-20 flex-1">
          <TripRecordSection
            trip={trip}
            scrollEndCount={scrollEndCount}
            initialState={initialRecordState}
          />
        </View>
      </ScrollView>

      {hasBottomBar ? (
        <TripDetailBottomBar
          isSettlementVisible={canStartSettlement(trip)}
          onPressSettlement={handlePressSettlement}
          onPressManualExpense={handlePressManualExpense}
          onPressReceiptExpense={handlePressReceiptExpense}
        />
      ) : null}
      <ImageSourceDialog {...scan.scanDialog} />
      <CameraPermissionDialog {...scan.permissionDialog} />
      <ReceiptConsentDialog
        {...receiptConsent.consentDialog}
        onError={handleReceiptConsentError}
      />
      {scanError ? (
        <Toast message={scanError} onDismiss={() => setScanError(null)} />
      ) : null}
      {resultToastMessage && onDismissResultToast ? (
        <Toast
          variant="compact"
          message={resultToastMessage}
          onDismiss={handleDismissResultToast}
        />
      ) : null}
    </SafeAreaView>
  );
}
