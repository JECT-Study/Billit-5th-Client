import { AxiosError } from 'axios';

import {
  canCancelSettlement,
  getCancelSettlementErrorMessage,
  getSettlementParticipants,
  SETTLEMENT_CANCEL_NOT_ALLOWED_MESSAGE,
} from '@/features/settlement/detail/settlementDetail';
import type { SettlementTransfer } from '@/features/settlement/settlementSchema';
import type { Participant } from '@/features/trip/tripDetailSchema';

function transfer(receivedAt: string | null): SettlementTransfer {
  return {
    transferId: 't-1',
    senderTripMemberId: 'm-2',
    receiverTripMemberId: 'm-1',
    currency: 'KRW',
    amount: '1000.00',
    receivedAt,
    isReceivable: receivedAt === null,
  };
}

describe('canCancelSettlement', () => {
  it('정산중이고 받은 송금이 없으면 취소할 수 있다', () => {
    expect(
      canCancelSettlement({
        status: 'IN_PROGRESS',
        transfers: [transfer(null), transfer(null)],
      }),
    ).toBe(true);
    expect(canCancelSettlement({ status: 'IN_PROGRESS', transfers: [] })).toBe(
      true,
    );
  });

  it('받은 송금이 하나라도 있으면 취소할 수 없다', () => {
    expect(
      canCancelSettlement({
        status: 'IN_PROGRESS',
        transfers: [transfer(null), transfer('2026-10-18T01:00:00Z')],
      }),
    ).toBe(false);
  });

  it.each(['COMPLETED', 'CANCELED'] as const)(
    '%s 정산은 취소할 수 없다',
    (status) => {
      expect(canCancelSettlement({ status, transfers: [] })).toBe(false);
    },
  );
});

function apiError(status: number, code: string, message?: string) {
  return new AxiosError('error', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: {} as never,
    data: { code, message },
  });
}

describe('getCancelSettlementErrorMessage', () => {
  it('409 SETTLEMENT_CANCELLATION_NOT_ALLOWED는 취소 불가 문구를 보여준다', () => {
    expect(
      getCancelSettlementErrorMessage(
        apiError(409, 'SETTLEMENT_CANCELLATION_NOT_ALLOWED', '서버 문구'),
      ),
    ).toBe(SETTLEMENT_CANCEL_NOT_ALLOWED_MESSAGE);
  });

  it('그 외 오류는 서버 문구를, 없으면 기본 문구를 보여준다', () => {
    expect(
      getCancelSettlementErrorMessage(apiError(403, 'FORBIDDEN', '권한 없음')),
    ).toBe('권한 없음');
    expect(getCancelSettlementErrorMessage(new Error('network'))).toBe(
      '정산을 취소하지 못했어요. 다시 시도해주세요.',
    );
  });
});

function participant(
  index: number,
  overrides: Partial<Participant> = {},
): Participant {
  return {
    tripMemberId: `m-${index}`,
    memberId: `member-${index}`,
    tripNickname: `닉네임${index}`,
    role: 'MEMBER',
    participantStatus: 'MEMBER',
    shareAmountKrw: '0.00',
    ...overrides,
  };
}

describe('getSettlementParticipants', () => {
  const participants = [
    participant(1),
    participant(2),
    participant(3, { tripNickname: '나간 회원 1', participantStatus: 'LEFT' }),
  ];

  it('정산 참여자 순서를 따르되 나를 맨 위로 올리고 (나)를 붙인다', () => {
    expect(
      getSettlementParticipants(
        ['m-1', 'm-2', 'm-3'],
        participants,
        'member-2',
      ),
    ).toEqual([
      { tripMemberId: 'm-2', label: '닉네임2 (나)', kind: 'me' },
      { tripMemberId: 'm-1', label: '닉네임1', kind: 'member' },
      { tripMemberId: 'm-3', label: '나간 회원 1', kind: 'member' },
    ]);
  });

  it('여행 참여자에서 찾을 수 없으면 삭제된 참여자로 보여준다', () => {
    expect(
      getSettlementParticipants(['m-9', 'm-1'], participants, null),
    ).toEqual([
      { tripMemberId: 'm-9', label: '(삭제된 참여자)', kind: 'deleted' },
      { tripMemberId: 'm-1', label: '닉네임1', kind: 'member' },
    ]);
  });

  it('memberId가 없는 게스트는 나로 보지 않는다', () => {
    const guest = participant(4, { memberId: null });
    expect(getSettlementParticipants(['m-4'], [guest], null)).toEqual([
      { tripMemberId: 'm-4', label: '닉네임4', kind: 'member' },
    ]);
  });
});
