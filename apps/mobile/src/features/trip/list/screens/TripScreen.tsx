import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePrefetchTrip } from '@/features/trip/hooks/usePrefetchTrip';
import { InviteCodeDialog } from '@/features/trip/invitation/components/InviteCodeDialog';
import { TripCardSkeleton } from '@/features/trip/list/components/TripCardSkeleton';
import { TripCardStack } from '@/features/trip/list/components/TripCardStack';
import { TripKebabMenu } from '@/features/trip/list/components/TripKebabMenu';
import { TripEmptyState } from '@/features/trip/list/components/TripEmptyState';
import { TripFilterTabs } from '@/features/trip/list/components/TripFilterTabs';
import { TripFilterTabsSkeleton } from '@/features/trip/list/components/TripFilterTabsSkeleton';
import { TripHomeHeader } from '@/features/trip/list/components/TripHomeHeader';
import { TripListItem } from '@/features/trip/list/components/TripListItem';
import { TripListItemSkeleton } from '@/features/trip/list/components/TripListItemSkeleton';
import { useInviteCodeDialogOnSignup } from '@/features/trip/invitation/hooks/useInviteCodeDialogOnSignup';
import { useTripListQuery } from '@/features/trip/list/hooks/useTripListQuery';
import { getTodayIsoDate } from '@/features/trip/list/tripListDisplay';
import type {
  TripListFilter,
  TripListItem as TripListItemData,
} from '@/features/trip/list/tripListSchema';
import { canOpenTripDetail } from '@/features/trip/tripPermission';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { GradientBackground } from '@/shared/ui/GradientBackground';
import { MoreIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

let nextListSession = 0;
const LIST_SKELETON_KEYS = ['first', 'second', 'third', 'fourth'] as const;
const MIN_LISTED_TRIPS = 6;

type Props = { onOpenParticipantSheet: (tripId: string) => void };

export function TripScreen({ onOpenParticipantSheet }: Props) {
  const [filter, setFilter] = useState<TripListFilter | undefined>(undefined);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const inviteCodeDialogState = useInviteCodeDialogOnSignup();
  const [listSession, setListSession] = useState(() => ({
    today: getTodayIsoDate(),
    id: ++nextListSession,
    isManualRefresh: false,
  }));
  const hasFocused = useRef(false);
  const { today, id: sessionId } = listSession;
  const tripListQuery = useTripListQuery(today, filter, sessionId);
  const ongoingTripListQuery = useTripListQuery(today, 'ONGOING', sessionId);
  const prefetchTrip = usePrefetchTrip();

  const handleRefreshList = useCallback(() => {
    setListSession({
      today: getTodayIsoDate(),
      id: ++nextListSession,
      isManualRefresh: false,
    });
  }, []);

  function handlePullToRefresh() {
    setListSession({
      today: getTodayIsoDate(),
      id: ++nextListSession,
      isManualRefresh: true,
    });
  }

  useFocusEffect(
    useCallback(() => {
      if (hasFocused.current) handleRefreshList();
      hasFocused.current = true;
      let previousState = AppState.currentState;
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active' && previousState !== 'active')
          handleRefreshList();
        previousState = state;
      });
      return () => subscription.remove();
    }, [handleRefreshList]),
  );

  const trips = useMemo(
    () => tripListQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [tripListQuery.data],
  );
  const ongoingTrips = useMemo(
    () => ongoingTripListQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [ongoingTripListQuery.data],
  );
  const isListSkeletonVisible = useSkeletonVisible(tripListQuery.isPending);
  const isOngoingSkeletonVisible = useSkeletonVisible(
    ongoingTripListQuery.isPending,
  );
  // 진행중 여행은 위 카드에서 보여주므로 전체 목록에서는 뺀다
  const listedTrips = useMemo(
    () =>
      filter === undefined
        ? trips.filter((trip) => trip.scheduleStatus !== 'ONGOING')
        : trips,
    [filter, trips],
  );
  const isEmpty =
    !tripListQuery.isPending && !isListSkeletonVisible && trips.length === 0;
  const isOnlyOngoingLeft =
    filter === undefined &&
    !tripListQuery.isPending &&
    !tripListQuery.hasNextPage &&
    trips.length > 0 &&
    listedTrips.length === 0;

  // 진행중 여행을 빼고 나면 스크롤할 만큼 남지 않을 수 있어, 그때는 다음 페이지를 바로 이어 불러온다
  const shouldFillList =
    listedTrips.length < MIN_LISTED_TRIPS &&
    tripListQuery.hasNextPage &&
    !tripListQuery.isFetching &&
    !tripListQuery.isShowingPreviousData;
  const { fetchNextPage } = tripListQuery;
  useEffect(() => {
    if (shouldFillList) void fetchNextPage();
  }, [shouldFillList, fetchNextPage]);
  // 보여줄 데이터가 아직 없을 때만 스켈레톤을 보인다. 새로고침은 기존 목록 위에 스피너만 돈다.
  // 금방 끝나는 로딩(탭을 처음 누를 때 등)에서는 자리만 잡고 스켈레톤은 띄우지 않는다.
  const isOngoingPending =
    ongoingTripListQuery.isPending || isOngoingSkeletonVisible;
  const isListPending = tripListQuery.isPending || isListSkeletonVisible;
  // 홈에 처음 들어와 카드와 목록이 모두 없을 때는 탭바도 스켈레톤으로 그려 화면 전체를 같은 톤으로 맞춘다.
  // 탭을 바꿀 때는 탭바를 그대로 두고 목록만 바꾼다.
  const isFirstLoading =
    filter === undefined && isOngoingPending && isListPending;
  const isFirstLoadingVisible =
    isOngoingSkeletonVisible || isListSkeletonVisible;

  function handlePressNotification() {
    // TODO: 알림 화면이 생기면 이동
  }

  function handlePressCreateTrip() {
    router.push('/trips/new');
  }

  function handlePressJoinWithInviteCode() {
    setIsMenuOpen(false);
    inviteCodeDialogState.open();
  }

  function handleCloseInviteCodeDialog() {
    inviteCodeDialogState.close();
  }

  const inviteCodeDialog = inviteCodeDialogState.isOpen ? (
    <InviteCodeDialog onClose={handleCloseInviteCodeDialog} />
  ) : null;

  // 시작된 여행은 여행방 상세로, 초대중(확정 전) 여행은 참여 현황 시트를 연다.
  function handlePressInTrip(trip: TripListItemData) {
    if (canOpenTripDetail(trip)) prefetchTrip(trip.tripId);
  }

  function handlePressTrip(trip: TripListItemData) {
    if (canOpenTripDetail(trip)) {
      router.push({
        pathname: '/trips/[tripId]',
        params: { tripId: trip.tripId },
      });
      return;
    }
    onOpenParticipantSheet(trip.tripId);
  }

  function handlePressMore() {
    setIsMenuOpen((current) => !current);
  }

  function handleCloseMenu() {
    setIsMenuOpen(false);
  }

  function handlePressMenuCreateTrip() {
    setIsMenuOpen(false);
    router.push('/trips/new');
  }

  function handleChangeFilter(nextFilter: TripListFilter | undefined) {
    setListSession((current) => ({ ...current, isManualRefresh: false }));
    setFilter(nextFilter);
  }

  // 바닥 근처까지 내려오면 다음 페이지를 불러온다
  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const distanceFromBottom =
      contentSize.height - contentOffset.y - layoutMeasurement.height;
    if (
      distanceFromBottom < 200 &&
      tripListQuery.hasNextPage &&
      !tripListQuery.isFetching &&
      !tripListQuery.isShowingPreviousData
    ) {
      void tripListQuery.fetchNextPage();
    }
  }

  // 전체 여행 목록이 비었을 때는 기존 첫 여행방 안내
  if (isEmpty && filter === undefined) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} className="flex-1">
        {/* Figma: 여행방 없음 (3037:54776) */}
        <GradientBackground endColor={COLORS['sky-gradient-end']} />
        <TripHomeHeader onPressNotification={handlePressNotification} />
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          refreshControl={
            <RefreshControl
              refreshing={
                listSession.isManualRefresh && tripListQuery.isFetching
              }
              onRefresh={handlePullToRefresh}
            />
          }
        >
          <TripEmptyState
            onPressCreateTrip={handlePressCreateTrip}
            onPressJoinWithInviteCode={handlePressJoinWithInviteCode}
          />
        </ScrollView>
        {inviteCodeDialog}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1">
      <GradientBackground />
      <TripHomeHeader onPressNotification={handlePressNotification} />
      <View
        className="bg-surface-default px-24 pb-8 pt-4"
        style={{ elevation: 1, zIndex: 1 }}
      >
        {isOngoingPending ? (
          // 카드 자리가 접혔다 펴지면 아래 탭이 튀므로, 지연 중에도 높이는 유지하고 보이지만 않게 한다.
          <View className={isOngoingSkeletonVisible ? undefined : 'opacity-0'}>
            <TripCardSkeleton />
          </View>
        ) : ongoingTrips.length > 0 ? (
          <TripCardStack
            key={sessionId}
            trips={ongoingTrips}
            onPressInTrip={handlePressInTrip}
            onPressTrip={handlePressTrip}
          />
        ) : (
          // 진행중인 여행이 없을 때 상단 생성 CTA를 보여준다.
          <View className="mt-32 gap-10">
            <Text className="text-caption-1 text-gray-4 text-center font-semibold">
              아직 진행 중인 여행이 없어요.
            </Text>
            <Button label="새 여행방 만들기" onPress={handlePressCreateTrip} />
          </View>
        )}

        <View
          className={
            isOngoingPending || ongoingTrips.length > 0
              ? 'mt-[33px]'
              : 'mt-[38px]'
          }
        >
          {isFirstLoading ? (
            <View className={isFirstLoadingVisible ? undefined : 'opacity-0'}>
              <TripFilterTabsSkeleton />
            </View>
          ) : (
            <TripFilterTabs value={filter} onChange={handleChangeFilter} />
          )}
        </View>
      </View>

      <ScrollView
        className="bg-surface-default flex-1"
        contentContainerClassName="pb-[120px]"
        onScroll={handleScroll}
        refreshControl={
          <RefreshControl
            refreshing={
              listSession.isManualRefresh &&
              tripListQuery.isFetching &&
              !tripListQuery.isFetchingNextPage
            }
            onRefresh={handlePullToRefresh}
          />
        }
        removeClippedSubviews={false}
        scrollEventThrottle={100}
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-2 px-24">
          {isListPending
            ? isListSkeletonVisible &&
              LIST_SKELETON_KEYS.map((key) => (
                <TripListItemSkeleton key={key} />
              ))
            : listedTrips.map((trip) => (
                <TripListItem
                  key={trip.tripId}
                  trip={trip}
                  today={today}
                  onPressIn={handlePressInTrip}
                  onPress={handlePressTrip}
                />
              ))}
          {tripListQuery.isFetchingNextPage ? <TripListItemSkeleton /> : null}
        </View>
        {isOnlyOngoingLeft ? (
          <Text className="text-strong text-body-1 pt-[109px] text-center font-semibold">
            {'다른 여행방이 없어요.\n진행 중인 여행은 위에서 확인할 수 있어요.'}
          </Text>
        ) : null}
      </ScrollView>

      {isMenuOpen ? (
        <Pressable
          accessibilityLabel="메뉴 닫기"
          onPress={handleCloseMenu}
          style={StyleSheet.absoluteFill}
        />
      ) : null}

      <View
        pointerEvents="box-none"
        className="absolute bottom-[22px] right-[38px] items-end gap-6"
      >
        {isMenuOpen ? (
          <TripKebabMenu
            onPressCreateTrip={handlePressMenuCreateTrip}
            onPressJoinWithInviteCode={handlePressJoinWithInviteCode}
          />
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="더보기"
          accessibilityState={{ expanded: isMenuOpen }}
          onPress={handlePressMore}
          className="bg-gray-8 rounded-100 p-10"
        >
          <MoreIcon color={COLORS.white} />
        </Pressable>
      </View>
      {inviteCodeDialog}
    </SafeAreaView>
  );
}
