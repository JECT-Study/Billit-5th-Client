import type { TripLeavePreview } from '@/features/trip/list/tripLeavePreviewSchema';
import type { TripListItem } from '@/features/trip/list/tripListSchema';
import { parseApiError } from '@/lib/apiError';

export type TripRemovalDialogType =
  'leaveConfirm' | 'leaveUnsettled' | 'deleteConfirm' | 'deleteBlocked';

export type TripRemovalTarget = Pick<TripListItem, 'tripId' | 'myRole'>;

export type TripRemovalAction = 'leave' | 'delete';

export type TripRemovalNotice = {
  message: string;
  variant: 'standard' | 'compact';
};

export type TripRemovalErrorOutcome =
  | { type: 'deleteBlocked' }
  | { type: 'notice'; notice: TripRemovalNotice; shouldRefetchList: boolean };

const LEAVE_SUCCESS_MESSAGE = '여행방에서 나갔어요.';
const DELETE_SUCCESS_MESSAGE = '여행방을 삭제했어요.';
const LEAVE_FAILED_MESSAGE = '여행방에서 나가지 못했어요. 다시 시도해주세요.';
const DELETE_FAILED_MESSAGE = '여행방을 삭제하지 못했어요. 다시 시도해주세요.';

export function getTripRemovalAction(
  type: TripRemovalDialogType,
): TripRemovalAction | null {
  if (type === 'leaveConfirm' || type === 'leaveUnsettled') return 'leave';
  if (type === 'deleteConfirm') return 'delete';
  return null;
}

// 건수는 안내용이라 조회가 실패해도 나가기를 막지 않는다.
export async function getTripRemovalDialogType(
  trip: TripRemovalTarget,
  fetchLeavePreview: (tripId: string) => Promise<TripLeavePreview>,
): Promise<TripRemovalDialogType> {
  if (trip.myRole === 'ADMIN') return 'deleteConfirm';

  try {
    const preview = await fetchLeavePreview(trip.tripId);
    const pendingCount =
      preview.unsettledExpenseCount + preview.inProgressSettlementCount;
    return pendingCount > 0 ? 'leaveUnsettled' : 'leaveConfirm';
  } catch {
    return 'leaveConfirm';
  }
}

export function getTripRemovalSuccessNotice(
  action: TripRemovalAction,
): TripRemovalNotice {
  return {
    message:
      action === 'leave' ? LEAVE_SUCCESS_MESSAGE : DELETE_SUCCESS_MESSAGE,
    variant: 'compact',
  };
}

export function getTripRemovalErrorOutcome(
  action: TripRemovalAction,
  error: unknown,
): TripRemovalErrorOutcome {
  const apiError = parseApiError(error);

  if (action === 'delete' && apiError?.code === 'TRIP_RECORDS_EXIST') {
    return { type: 'deleteBlocked' };
  }

  return {
    type: 'notice',
    notice: {
      message:
        apiError?.message ??
        (action === 'leave' ? LEAVE_FAILED_MESSAGE : DELETE_FAILED_MESSAGE),
      variant: 'standard',
    },
    shouldRefetchList: apiError?.status === 404,
  };
}

export type TripRemovalDialogContent = {
  title: string;
  description: string | string[];
  confirmLabel?: string;
};

const LEAVE_DESCRIPTION = [
  '나간 여행은 여행 시작 전에 참여코드로\n다시 참여할 수 있어요.',
  '여행방을 나가더라도 기존 정산결과는\n"내 정산내역"에서 확인할 수 있어요.',
];

export const TRIP_REMOVAL_DIALOG_CONTENTS: Record<
  TripRemovalDialogType,
  TripRemovalDialogContent
> = {
  leaveConfirm: {
    title: '이 여행방에서 나갈까요?',
    description: LEAVE_DESCRIPTION,
    confirmLabel: '나가기',
  },
  leaveUnsettled: {
    title: '아직 정산이 남아있어요!',
    description: LEAVE_DESCRIPTION,
    confirmLabel: '나가기',
  },
  deleteConfirm: {
    title: '여행방을 삭제할까요?',
    description: '모든 정보가 영구적으로 삭제되며\n복원할 수 없습니다.',
    confirmLabel: '삭제하기',
  },
  deleteBlocked: {
    title: '여행방을 삭제할 수 없어요!',
    description: [
      '관리자는 지출이나 정산 기록이 있을\n경우, 여행방을 삭제할 수 없습니다.',
      '여행방 삭제를 원할 경우, 지출과 정산\n기록을 삭제 후 재시도해 주세요.',
    ],
  },
};
