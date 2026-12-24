import { AxiosError } from 'axios';

import {
  getTripRemovalAction,
  getTripRemovalDialogType,
  getTripRemovalErrorOutcome,
  TRIP_REMOVAL_DIALOG_CONTENTS,
} from '@/features/trip/list/tripRemovalDialog';

function toApiError(status: number, code: string, message = '서버 메시지') {
  return new AxiosError('error', undefined, undefined, undefined, {
    status,
    data: { code, message },
  } as never);
}

const member = { tripId: 'trip-1', myRole: 'MEMBER' } as const;
const admin = { tripId: 'trip-1', myRole: 'ADMIN' } as const;

describe('getTripRemovalDialogType', () => {
  it('관리자는 TRIP-12를 조회하지 않고 삭제 확인을 띄운다', async () => {
    const fetchLeavePreview = jest.fn();

    await expect(
      getTripRemovalDialogType(admin, fetchLeavePreview),
    ).resolves.toBe('deleteConfirm');
    expect(fetchLeavePreview).not.toHaveBeenCalled();
  });

  it.each([
    [{ unsettledExpenseCount: 2, inProgressSettlementCount: 0 }],
    [{ unsettledExpenseCount: 0, inProgressSettlementCount: 1 }],
  ])('건수 합이 0보다 크면 정산 남음 안내를 띄운다: %o', async (preview) => {
    await expect(
      getTripRemovalDialogType(member, jest.fn().mockResolvedValue(preview)),
    ).resolves.toBe('leaveUnsettled');
  });

  it('건수가 모두 0이면 기본 나가기 확인을 띄운다', async () => {
    const fetchLeavePreview = jest.fn().mockResolvedValue({
      unsettledExpenseCount: 0,
      inProgressSettlementCount: 0,
    });

    await expect(
      getTripRemovalDialogType(member, fetchLeavePreview),
    ).resolves.toBe('leaveConfirm');
    expect(fetchLeavePreview).toHaveBeenCalledWith('trip-1');
  });

  it.each([
    ['404', toApiError(404, 'COMMON_NOT_FOUND')],
    ['403', toApiError(403, 'COMMON_FORBIDDEN')],
    ['네트워크 오류', new AxiosError('Network Error', AxiosError.ERR_NETWORK)],
  ])('조회가 실패(%s)하면 기본 나가기 확인으로 넘어간다', async (_, error) => {
    await expect(
      getTripRemovalDialogType(member, jest.fn().mockRejectedValue(error)),
    ).resolves.toBe('leaveConfirm');
  });
});

describe('getTripRemovalErrorOutcome', () => {
  it('삭제가 409 TRIP_RECORDS_EXIST면 삭제 불가 팝업으로 바꾼다', () => {
    expect(
      getTripRemovalErrorOutcome(
        'delete',
        toApiError(409, 'TRIP_RECORDS_EXIST'),
      ),
    ).toEqual({ type: 'deleteBlocked' });
  });

  it('404면 서버 메시지로 안내하고 목록을 다시 조회한다', () => {
    expect(
      getTripRemovalErrorOutcome(
        'leave',
        toApiError(404, 'COMMON_NOT_FOUND', '여행을 찾을 수 없습니다.'),
      ),
    ).toEqual({
      type: 'notice',
      notice: { message: '여행을 찾을 수 없습니다.', variant: 'standard' },
      shouldRefetchList: true,
    });
  });

  it('403은 서버 메시지로 안내하고 목록은 그대로 둔다', () => {
    expect(
      getTripRemovalErrorOutcome(
        'delete',
        toApiError(403, 'COMMON_FORBIDDEN', '권한이 없습니다.'),
      ),
    ).toEqual({
      type: 'notice',
      notice: { message: '권한이 없습니다.', variant: 'standard' },
      shouldRefetchList: false,
    });
  });

  it('서버 메시지가 없는 네트워크 오류는 기본 문구로 안내한다', () => {
    const outcome = getTripRemovalErrorOutcome(
      'leave',
      new AxiosError('Network Error', AxiosError.ERR_NETWORK),
    );

    expect(outcome).toMatchObject({
      type: 'notice',
      notice: { message: '여행방에서 나가지 못했어요. 다시 시도해주세요.' },
      shouldRefetchList: false,
    });
  });
});

describe('TRIP_REMOVAL_DIALOG_CONTENTS', () => {
  it('삭제 불가 팝업은 취소 버튼만 둔다', () => {
    expect(TRIP_REMOVAL_DIALOG_CONTENTS.deleteBlocked.confirmLabel).toBe(
      undefined,
    );
    expect(getTripRemovalAction('deleteBlocked')).toBe(null);
  });

  it('나가기 팝업은 나가기, 삭제 확인은 삭제 요청으로 이어진다', () => {
    expect(getTripRemovalAction('leaveConfirm')).toBe('leave');
    expect(getTripRemovalAction('leaveUnsettled')).toBe('leave');
    expect(getTripRemovalAction('deleteConfirm')).toBe('delete');
  });
});
