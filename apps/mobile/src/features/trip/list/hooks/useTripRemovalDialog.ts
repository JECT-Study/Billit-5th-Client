import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { useLeaveTripMutation } from '@/features/trip/list/hooks/useLeaveTripMutation';
import {
  getTripRemovalAction,
  getTripRemovalDialogType,
  getTripRemovalErrorOutcome,
  getTripRemovalSuccessNotice,
  type TripRemovalDialogType,
  type TripRemovalNotice,
  type TripRemovalTarget,
} from '@/features/trip/list/tripRemovalDialog';
import { getTripLeavePreview } from '@/features/trip/services/tripApi';
import { useDeleteTripMutation } from '@/features/trip/settings/hooks/useDeleteTripMutation';
import { tripKeys } from '@/features/trip/tripKeys';

export type TripRemovalDialog = {
  type: TripRemovalDialogType;
  tripId: string;
};

export type TripRemovalDialogState = {
  dialog: TripRemovalDialog | null;
  checkingTripId: string | null;
  notice: TripRemovalNotice | null;
};

export const INITIAL_TRIP_REMOVAL_DIALOG_STATE: TripRemovalDialogState = {
  dialog: null,
  checkingTripId: null,
  notice: null,
};

export function useTripRemovalDialog() {
  const queryClient = useQueryClient();
  const leaveTripMutation = useLeaveTripMutation();
  const deleteTripMutation = useDeleteTripMutation();
  const [state, setState] = useState<TripRemovalDialogState>(
    INITIAL_TRIP_REMOVAL_DIALOG_STATE,
  );
  const isConfirming =
    leaveTripMutation.isPending || deleteTripMutation.isPending;

  function fetchLeavePreview(tripId: string) {
    return queryClient.fetchQuery({
      queryKey: tripKeys.leavePreview(tripId),
      queryFn: () => getTripLeavePreview(tripId),
      staleTime: 0,
      gcTime: 0,
      retry: false,
    });
  }

  async function requestRemoval(trip: TripRemovalTarget) {
    if (state.dialog || state.checkingTripId || isConfirming) return;

    if (trip.myRole === 'MEMBER') {
      setState((current) => ({ ...current, checkingTripId: trip.tripId }));
    }
    const type = await getTripRemovalDialogType(trip, fetchLeavePreview);
    setState((current) => {
      if (current.dialog) return current;
      if (trip.myRole === 'MEMBER' && current.checkingTripId !== trip.tripId) {
        return current;
      }
      return {
        ...current,
        checkingTripId: null,
        dialog: { type, tripId: trip.tripId },
      };
    });
  }

  function cancel() {
    if (isConfirming) return;
    setState((current) => ({ ...current, dialog: null }));
  }

  async function confirm() {
    const dialog = state.dialog;
    if (!dialog || isConfirming) return;
    const action = getTripRemovalAction(dialog.type);
    if (!action) return;

    try {
      if (action === 'leave') {
        await leaveTripMutation.mutateAsync(dialog.tripId);
      } else {
        await deleteTripMutation.mutateAsync(dialog.tripId);
        // 설정 화면과 달리 상세가 열려 있지 않아 바로 지운다.
        queryClient.removeQueries({ queryKey: tripKeys.detail(dialog.tripId) });
      }
      setState((current) => ({
        ...current,
        dialog: null,
        notice: getTripRemovalSuccessNotice(action),
      }));
    } catch (error) {
      const outcome = getTripRemovalErrorOutcome(action, error);
      if (outcome.type === 'deleteBlocked') {
        setState((current) => ({
          ...current,
          dialog: { type: 'deleteBlocked', tripId: dialog.tripId },
        }));
        return;
      }
      if (outcome.shouldRefetchList) {
        void queryClient.invalidateQueries({ queryKey: tripKeys.lists() });
      }
      setState((current) => ({
        ...current,
        dialog: null,
        notice: outcome.notice,
      }));
    }
  }

  function dismissNotice() {
    setState((current) => ({ ...current, notice: null }));
  }

  return {
    dialog: state.dialog,
    checkingTripId: state.checkingTripId,
    notice: state.notice,
    isConfirming,
    requestRemoval,
    cancel,
    confirm,
    dismissNotice,
  };
}
