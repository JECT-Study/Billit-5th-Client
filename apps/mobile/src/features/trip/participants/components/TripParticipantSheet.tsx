import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  router,
  useFocusEffect,
  useIsFocused,
  useNavigation,
  useNavigationContainerRef,
} from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { trackEvent } from '@/lib/analytics';

import { ParticipantList } from '@/features/trip/participants/components/ParticipantList';
import { ParticipantSheetSkeleton } from '@/features/trip/participants/components/ParticipantSheetSkeleton';
import { TripInvitationStatus } from '@/features/trip/participants/components/TripInvitationStatus';
import { ParticipantSheetActions } from '@/features/trip/participants/components/ParticipantSheetActions';
import {
  confirmTrip,
  getTripInvitation,
} from '@/features/trip/services/tripApi';
import type { Participant } from '@/features/trip/tripDetailSchema';
import { formatInvitationShareMessage } from '@/features/trip/invitation/tripInvitationShare';
import { tripKeys } from '@/features/trip/tripKeys';
import { formatTripDateRange } from '@/features/trip/list/tripListDisplay';
import {
  canManageTripParticipants,
  canOpenTrip,
} from '@/features/trip/participants/tripParticipantPermissions';
import { useParticipantSheetGesture } from '@/features/trip/participants/hooks/useParticipantSheetGesture';
import { useParticipantDetail } from '@/features/trip/participants/hooks/useParticipantDetail';
import { getParticipantSkeletonCounts } from '@/features/trip/participants/participantSheetPlaceholder';
import { participantErrorMessage } from '@/features/trip/participants/tripParticipantError';
import { Button } from '@/shared/ui/Button';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';

type Props = { tripId: string };

export function TripParticipantSheet({ tripId }: Props) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const rootNavigation = useNavigationContainerRef();
  const isFocused = useIsFocused();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);
  const scrollOffset = useRef(0);
  const [isSharing, setSharing] = useState(false);
  const [menuTripState, setMenuTripState] = useState<string | null>(null);
  const shareInProgress = useRef(false);
  const allowRemove = useRef(false);
  const [skeletonCounts] = useState(() =>
    getParticipantSkeletonCounts(queryClient, tripId),
  );
  const hasFocused = useRef(false);
  const closeSheet = useCallback(() => {
    allowRemove.current = true;
    router.dismissTo('/trips');
  }, []);
  const { detail, trip, accessNotice, refresh } = useParticipantDetail(
    tripId,
    closeSheet,
    isFocused,
  );
  const confirm = useMutation({
    mutationFn: () => confirmTrip(tripId),
    retry: false,
    onSuccess: () => {
      if (trip) {
        trackEvent('confirm_trip', {
          participant_count: trip.registeredMemberCount,
        });
      }
      return refresh();
    },
  });
  const canManage = canManageTripParticipants(trip);
  const isReadyToOpen = canOpenTrip(trip);
  const menuStateKey = trip
    ? `${trip.tripId}:${trip.memberCapacity}:${trip.registeredMemberCount}:${trip.status}:${trip.myRole}`
    : '';
  const isMenuOpen = isReadyToOpen && menuTripState === menuStateKey;
  const emptyCount = trip
    ? Math.max(0, trip.memberCapacity - trip.registeredMemberCount)
    : 0;
  const isMutating = confirm.isPending;
  const isBusy = isMutating || isSharing;
  const {
    sheetTranslateY,
    dimOpacity,
    handleSheetLayout,
    sheetPanResponder,
    animateClose,
  } = useParticipantSheetGesture(isBusy, closeSheet, scrollOffset);

  useEffect(
    () =>
      // Android 뒤로가기로 닫을 때도 시트를 내린 뒤 화면을 닫는다.
      navigation.addListener('beforeRemove', (event) => {
        if (allowRemove.current) return;
        event.preventDefault();
        if (isBusy) return;
        animateClose(() => {
          allowRemove.current = true;
          // 상위 스택의 이동에 시트의 source가 붙으면 무시되므로 루트에서 재실행한다.
          rootNavigation.current?.dispatch(event.data.action);
        });
      }),
    [animateClose, isBusy, navigation, rootNavigation],
  );

  useFocusEffect(
    useCallback(() => {
      // 편집·설정 화면에서 돌아오면 최신 참여 현황을 다시 불러온다.
      if (!hasFocused.current) {
        hasFocused.current = true;
        return;
      }
      void queryClient.invalidateQueries({
        queryKey: tripKeys.detail(tripId),
      });
    }, [queryClient, tripId]),
  );

  async function handleShare() {
    if (isBusy || shareInProgress.current) return;
    shareInProgress.current = true;
    setSharing(true);
    try {
      await Share.share({
        message: formatInvitationShareMessage(await getTripInvitation(tripId)),
      });
    } catch (error) {
      setMessage(participantErrorMessage(error));
    } finally {
      shareInProgress.current = false;
      setSharing(false);
    }
  }

  async function handleConfirm() {
    if (isBusy || !isReadyToOpen) return;
    try {
      const result = await confirm.mutateAsync();
      if (result.status === 'CONFIRMED') {
        closeSheet();
        router.push({ pathname: '/trips/[tripId]', params: { tripId } });
      } else setMessage('참여자가 모두 모이면 여행방을 오픈할 수 있어요.');
    } catch (error) {
      setMessage(participantErrorMessage(error));
    }
  }

  function handleRequestClose() {
    if (isBusy) return;
    if (isMenuOpen) {
      setMenuTripState(null);
      return;
    }
    animateClose();
  }

  function handleDismissAccessNotice() {
    void queryClient.invalidateQueries({ queryKey: tripKeys.lists() });
    closeSheet();
  }

  function handleAddGuest() {
    if (!canManage || isBusy) return;
    router.push({
      pathname: '/trips/[tripId]/participants/guests/new',
      params: { tripId },
    });
  }

  function handleEditParticipant(participant: Participant) {
    if (!canManage || isBusy) return;
    router.push({
      pathname: '/trips/[tripId]/participants/guests/[tripMemberId]',
      params: { tripId, tripMemberId: participant.tripMemberId },
    });
  }

  function handleTripSettings() {
    if (!canManage || isBusy) return;
    setMenuTripState(null);
    router.push({
      pathname: '/trips/[tripId]/participants/settings',
      params: { tripId },
    });
  }

  function handleToggleMenu() {
    setMenuTripState((current) =>
      current === menuStateKey ? null : menuStateKey,
    );
  }

  function handleCloseMenu() {
    setMenuTripState(null);
  }

  function handleShareFromMenu() {
    setMenuTripState(null);
    void handleShare();
  }

  if (accessNotice) {
    return (
      <View className="flex-1 bg-black/60">
        <Toast message={accessNotice} onDismiss={handleDismissAccessNotice} />
      </View>
    );
  }

  return (
    <View className="flex-1 justify-end">
      <Animated.View
        pointerEvents="none"
        className="absolute inset-0 bg-black/60"
        style={{ opacity: dimOpacity }}
      />
      <Pressable
        accessibilityLabel="참여 현황 닫기"
        onPress={handleRequestClose}
        className="flex-1"
      />
      <Animated.View
        className="bg-surface-default rounded-t-30 pt-30 max-h-[90%] px-24"
        style={{
          paddingBottom: Math.max(insets.bottom, 20),
          transform: [{ translateY: sheetTranslateY }],
        }}
        onLayout={handleSheetLayout}
        {...sheetPanResponder.panHandlers}
      >
        {isMenuOpen && isReadyToOpen ? (
          <Pressable
            accessibilityLabel="메뉴 닫기"
            onPress={handleCloseMenu}
            className="absolute inset-0 z-10"
          />
        ) : null}
        {detail.isPending ? (
          <ParticipantSheetSkeleton
            emptyCount={skeletonCounts.emptyCount}
            memberCount={skeletonCounts.memberCount}
            isAdmin={skeletonCounts.isAdmin}
          />
        ) : !trip ? (
          <View className="gap-16 py-32">
            <Text className="text-secondary text-center">
              참여 현황을 불러오지 못했어요.
            </Text>
            <Button label="다시 시도" onPress={() => void detail.refetch()} />
          </View>
        ) : (
          <>
            <View
              {...sheetPanResponder.panHandlers}
              onStartShouldSetResponder={() =>
                !isBusy && scrollOffset.current <= 0
              }
              className="flex-row items-start justify-between gap-10"
            >
              <View className="ml-4 flex-1 gap-2">
                <Text
                  className="text-strong text-heading-1 font-medium"
                  numberOfLines={1}
                >
                  {trip.name}
                </Text>
                <Text className="text-secondary text-caption-1 font-semibold">
                  {formatTripDateRange(trip.startDate, trip.endDate)}
                </Text>
              </View>
              <TripInvitationStatus
                registeredMemberCount={trip.registeredMemberCount}
                isFull={emptyCount === 0}
              />
            </View>
            <ParticipantList
              trip={trip}
              emptyCount={emptyCount}
              canManage={canManage}
              onAddGuest={handleAddGuest}
              onEditParticipant={handleEditParticipant}
              onScrollOffsetChange={(offset) => {
                scrollOffset.current = offset;
              }}
            />
            {message ? (
              <Text
                accessibilityRole="alert"
                className="text-caption-1 text-red-alert-dark mb-8 text-center"
              >
                {message}
              </Text>
            ) : null}
            <ParticipantSheetActions
              trip={trip}
              canManage={canManage}
              emptyCount={emptyCount}
              isMenuOpen={isMenuOpen}
              isBusy={isBusy}
              isMutating={isMutating}
              isReadyToOpen={isReadyToOpen}
              onShare={() => void handleShare()}
              onShareFromMenu={handleShareFromMenu}
              onSettings={handleTripSettings}
              onToggleMenu={handleToggleMenu}
              onConfirm={() => void handleConfirm()}
            />
          </>
        )}
      </Animated.View>
    </View>
  );
}
