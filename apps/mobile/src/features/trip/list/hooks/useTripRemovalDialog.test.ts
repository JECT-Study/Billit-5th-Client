import { useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useState } from 'react';

import { useLeaveTripMutation } from '@/features/trip/list/hooks/useLeaveTripMutation';
import {
  INITIAL_TRIP_REMOVAL_DIALOG_STATE,
  useTripRemovalDialog,
  type TripRemovalDialogState,
} from '@/features/trip/list/hooks/useTripRemovalDialog';
import { useDeleteTripMutation } from '@/features/trip/settings/hooks/useDeleteTripMutation';
import { tripKeys } from '@/features/trip/tripKeys';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useState: jest.fn(),
}));

jest.mock('@tanstack/react-query', () => ({
  useQueryClient: jest.fn(),
}));

jest.mock('@/features/trip/services/tripApi', () => ({
  getTripLeavePreview: jest.fn(),
}));

jest.mock('@/features/trip/list/hooks/useLeaveTripMutation', () => ({
  useLeaveTripMutation: jest.fn(),
}));

jest.mock('@/features/trip/settings/hooks/useDeleteTripMutation', () => ({
  useDeleteTripMutation: jest.fn(),
}));

function toApiError(status: number, code: string, message = '서버 메시지') {
  return new AxiosError('error', undefined, undefined, undefined, {
    status,
    data: { code, message },
  } as never);
}

const member = { tripId: 'trip-1', myRole: 'MEMBER' } as const;
const admin = { tripId: 'trip-2', myRole: 'ADMIN' } as const;

describe('useTripRemovalDialog', () => {
  let state: TripRemovalDialogState;
  const fetchQuery = jest.fn();
  const removeQueries = jest.fn();
  const invalidateQueries = jest.fn();
  const leaveMutateAsync = jest.fn();
  const deleteMutateAsync = jest.fn();
  let isLeavePending = false;

  function setState(
    update:
      | TripRemovalDialogState
      | ((current: TripRemovalDialogState) => TripRemovalDialogState),
  ) {
    state = typeof update === 'function' ? update(state) : update;
  }

  beforeEach(() => {
    jest.resetAllMocks();
    state = INITIAL_TRIP_REMOVAL_DIALOG_STATE;
    isLeavePending = false;
    jest
      .mocked(useState)
      .mockImplementation((() => [state, setState]) as never);
    jest.mocked(useQueryClient).mockReturnValue({
      fetchQuery,
      removeQueries,
      invalidateQueries,
    } as never);
    jest.mocked(useLeaveTripMutation).mockImplementation(
      () =>
        ({
          mutateAsync: leaveMutateAsync,
          isPending: isLeavePending,
        }) as never,
    );
    jest.mocked(useDeleteTripMutation).mockReturnValue({
      mutateAsync: deleteMutateAsync,
      isPending: false,
    } as never);
  });

  it('일반 참여자는 조회하는 동안 해당 행을 막고, 건수가 있으면 정산 남음 안내를 띄운다', async () => {
    let resolvePreview: (value: unknown) => void = () => {};
    fetchQuery.mockReturnValue(
      new Promise((resolve) => {
        resolvePreview = resolve;
      }),
    );

    const request = useTripRemovalDialog().requestRemoval(member);

    expect(state.checkingTripId).toBe('trip-1');
    expect(state.dialog).toBe(null);
    expect(fetchQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: tripKeys.leavePreview('trip-1'),
        staleTime: 0,
        gcTime: 0,
        retry: false,
      }),
    );

    resolvePreview({ unsettledExpenseCount: 1, inProgressSettlementCount: 1 });
    await request;

    expect(state).toEqual({
      ...INITIAL_TRIP_REMOVAL_DIALOG_STATE,
      dialog: { type: 'leaveUnsettled', tripId: 'trip-1' },
    });
  });

  it('건수가 0이면 기본 나가기 확인을 띄운다', async () => {
    fetchQuery.mockResolvedValue({
      unsettledExpenseCount: 0,
      inProgressSettlementCount: 0,
    });

    await useTripRemovalDialog().requestRemoval(member);

    expect(state.dialog).toEqual({ type: 'leaveConfirm', tripId: 'trip-1' });
  });

  it.each([
    toApiError(404, 'COMMON_NOT_FOUND'),
    toApiError(403, 'COMMON_FORBIDDEN'),
    new AxiosError('Network Error', AxiosError.ERR_NETWORK),
  ])(
    '조회가 실패해도 오류 토스트 없이 기본 나가기 확인을 띄운다',
    async (error) => {
      fetchQuery.mockRejectedValue(error);

      await useTripRemovalDialog().requestRemoval(member);

      expect(state.dialog).toEqual({ type: 'leaveConfirm', tripId: 'trip-1' });
      expect(state.notice).toBe(null);
      expect(state.checkingTripId).toBe(null);
    },
  );

  it('관리자는 TRIP-12를 호출하지 않고 삭제 확인을 띄운다', async () => {
    await useTripRemovalDialog().requestRemoval(admin);

    expect(fetchQuery).not.toHaveBeenCalled();
    expect(state.dialog).toEqual({ type: 'deleteConfirm', tripId: 'trip-2' });
  });

  it('팝업이 열려 있으면 다른 여행의 요청을 무시한다', async () => {
    state = {
      ...state,
      dialog: { type: 'deleteConfirm', tripId: 'trip-2' },
    };

    await useTripRemovalDialog().requestRemoval(member);

    expect(fetchQuery).not.toHaveBeenCalled();
    expect(state.dialog).toEqual({ type: 'deleteConfirm', tripId: 'trip-2' });
  });

  it('나가기를 확인하면 TRIP-13을 보내고 완료 토스트를 띄운다', async () => {
    state = { ...state, dialog: { type: 'leaveUnsettled', tripId: 'trip-1' } };
    leaveMutateAsync.mockResolvedValue(undefined);

    await useTripRemovalDialog().confirm();

    expect(leaveMutateAsync).toHaveBeenCalledWith('trip-1');
    expect(deleteMutateAsync).not.toHaveBeenCalled();
    expect(state.dialog).toBe(null);
    expect(state.notice).toEqual({
      message: '여행방에서 나갔어요.',
      variant: 'compact',
    });
  });

  it('삭제를 확인하면 TRIP-14를 보내고 상세 캐시를 지운다', async () => {
    state = { ...state, dialog: { type: 'deleteConfirm', tripId: 'trip-2' } };
    deleteMutateAsync.mockResolvedValue(undefined);

    await useTripRemovalDialog().confirm();

    expect(deleteMutateAsync).toHaveBeenCalledWith('trip-2');
    expect(removeQueries).toHaveBeenCalledWith({
      queryKey: tripKeys.detail('trip-2'),
    });
    expect(state.notice).toEqual({
      message: '여행방을 삭제했어요.',
      variant: 'compact',
    });
  });

  it('삭제가 409 TRIP_RECORDS_EXIST면 확인 팝업을 삭제 불가 팝업으로 바꾼다', async () => {
    state = { ...state, dialog: { type: 'deleteConfirm', tripId: 'trip-2' } };
    deleteMutateAsync.mockRejectedValue(toApiError(409, 'TRIP_RECORDS_EXIST'));

    await useTripRemovalDialog().confirm();

    expect(state.dialog).toEqual({ type: 'deleteBlocked', tripId: 'trip-2' });
    expect(state.notice).toBe(null);
  });

  it('나가기가 404면 서버 메시지를 띄우고 목록을 다시 조회한다', async () => {
    state = { ...state, dialog: { type: 'leaveConfirm', tripId: 'trip-1' } };
    leaveMutateAsync.mockRejectedValue(
      toApiError(404, 'COMMON_NOT_FOUND', '여행을 찾을 수 없습니다.'),
    );

    await useTripRemovalDialog().confirm();

    expect(state.dialog).toBe(null);
    expect(state.notice).toEqual({
      message: '여행을 찾을 수 없습니다.',
      variant: 'standard',
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: tripKeys.lists(),
    });
  });

  it('403은 서버 메시지를 띄우고 목록은 다시 조회하지 않는다', async () => {
    state = { ...state, dialog: { type: 'leaveConfirm', tripId: 'trip-1' } };
    leaveMutateAsync.mockRejectedValue(
      toApiError(403, 'COMMON_FORBIDDEN', '권한이 없습니다.'),
    );

    await useTripRemovalDialog().confirm();

    expect(state.notice?.message).toBe('권한이 없습니다.');
    expect(invalidateQueries).not.toHaveBeenCalled();
  });

  it('삭제 불가 팝업에서는 확인 요청을 보내지 않는다', async () => {
    state = { ...state, dialog: { type: 'deleteBlocked', tripId: 'trip-2' } };

    await useTripRemovalDialog().confirm();

    expect(leaveMutateAsync).not.toHaveBeenCalled();
    expect(deleteMutateAsync).not.toHaveBeenCalled();
  });

  it('요청 중에는 확인과 취소를 무시한다', async () => {
    state = { ...state, dialog: { type: 'leaveConfirm', tripId: 'trip-1' } };
    isLeavePending = true;

    const dialog = useTripRemovalDialog();
    await dialog.confirm();
    dialog.cancel();

    expect(dialog.isConfirming).toBe(true);
    expect(leaveMutateAsync).not.toHaveBeenCalled();
    expect(state.dialog).toEqual({ type: 'leaveConfirm', tripId: 'trip-1' });
  });

  it('취소하면 팝업을 닫는다', () => {
    state = { ...state, dialog: { type: 'deleteBlocked', tripId: 'trip-2' } };

    useTripRemovalDialog().cancel();

    expect(state.dialog).toBe(null);
  });
});
